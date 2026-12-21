import type { Config } from '@netlify/functions';
import { readDb, mutateDb, nextId } from './_lib/store';
import { requireAuthInDb } from './_lib/auth';
import { appendAudit } from './_lib/audit';
import { json, errorJson, parseBody, handleError, toInt } from './_lib/http';

export default async (req: Request) => {
  try {
    if (req.method === 'GET') {
      const db = await readDb();
      const user = requireAuthInDb(req, db);
      const patientMap = new Map(db.patients.map((p) => [p.id, p]));

      if (user.role === 'admin') {
        const invoices = [...db.invoices]
          .sort((a, b) => b.issue_date.localeCompare(a.issue_date) || b.id - a.id)
          .map((i) => ({
            ...i,
            patient_name: patientMap.get(i.patient_id)?.full_name || '',
            health_insurance: patientMap.get(i.patient_id)?.health_insurance || '',
          }));
        const contracts = [...db.contracts]
          .sort((a, b) => b.start_date.localeCompare(a.start_date))
          .map((c) => ({ ...c, patient_name: patientMap.get(c.patient_id)?.full_name || '' }));
        return json({ invoices, contracts });
      }

      if (user.role === 'family') {
        const assigned = new Set(
          db.patient_assignments.filter((a) => a.user_id === user.id).map((a) => a.patient_id)
        );
        const invoices = db.invoices
          .filter((i) => assigned.has(i.patient_id))
          .sort((a, b) => b.issue_date.localeCompare(a.issue_date))
          .map((i) => ({ ...i, patient_name: patientMap.get(i.patient_id)?.full_name || '' }));
        const contracts = db.contracts
          .filter((c) => assigned.has(c.patient_id))
          .sort((a, b) => b.start_date.localeCompare(a.start_date))
          .map((c) => ({ ...c, patient_name: patientMap.get(c.patient_id)?.full_name || '' }));
        return json({ invoices, contracts });
      }

      return errorJson('No tenés permisos para ver facturación.', 403);
    }

    if (req.method === 'POST') {
      const b = await parseBody(req);
      const patientId = toInt(b.patient_id, 'Paciente');
      const amount = Number(b.amount);
      if (!Number.isFinite(amount) || amount <= 0) return errorJson('Importe de factura inválido', 400);

      const invoice = await mutateDb((db) => {
        const user = requireAuthInDb(req, db, ['admin']);
        const invoiceNumber = `FC-A-0001-${String(Math.floor(10000 + Math.random() * 89999))}`;
        const row = {
          id: nextId(db, 'invoices'),
          contract_id: null,
          patient_id: patientId,
          invoice_number: invoiceNumber,
          billing_period: b.billing_period || 'Período actual',
          issue_date: new Date().toISOString().slice(0, 10),
          due_date: b.due_date || new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10),
          amount,
          status: 'pending' as const,
          paid_at: null,
          payment_method: null,
          items: Array.isArray(b.items) ? b.items : [],
          created_at: new Date().toISOString(),
        };
        db.invoices.unshift(row);
        appendAudit(db, user, 'CREATE_INVOICE', 'invoices', row.id, `Factura ${invoiceNumber} por $${amount}`);
        return row;
      });
      return json({ invoice }, 201);
    }

    if (req.method === 'PATCH') {
      const b = await parseBody(req);
      const invId = toInt(b.id, 'Factura');
      const status = (b.status === 'paid' ? 'paid' : b.status === 'overdue' ? 'overdue' : 'pending') as
        | 'paid'
        | 'pending'
        | 'overdue';
      const invoice = await mutateDb((db) => {
        const user = requireAuthInDb(req, db, ['admin']);
        const row = db.invoices.find((i) => i.id === invId);
        if (!row) return null;
        row.status = status;
        if (status === 'paid') row.paid_at = new Date().toISOString();
        if (b.payment_method) row.payment_method = b.payment_method;
        appendAudit(db, user, 'UPDATE_INVOICE', 'invoices', invId, `Estado cambiado a ${status}`);
        return row;
      });
      if (!invoice) return errorJson('Factura no encontrada', 404);
      return json({ invoice });
    }

    return errorJson('Método no permitido', 405);
  } catch (err) {
    return handleError(err);
  }
};

export const config: Config = {
  path: '/api/billing',
};
