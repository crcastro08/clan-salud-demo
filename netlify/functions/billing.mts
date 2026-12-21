import type { Config } from '@netlify/functions';
import { query } from './_lib/db';
import { requireAuth } from './_lib/auth';
import { logAudit } from './_lib/audit';
import { json, errorJson, parseBody, handleError, toInt } from './_lib/http';

export default async (req: Request) => {
  try {
    const user = await requireAuth(req);

    if (req.method === 'GET') {
      if (user.role === 'admin') {
        const [invoices, contracts] = await Promise.all([
          query(`
            SELECT i.*, p.full_name AS patient_name, p.health_insurance
            FROM invoices i
            INNER JOIN patients p ON p.id = i.patient_id
            ORDER BY i.issue_date DESC, i.id DESC
          `),
          query(`
            SELECT c.*, p.full_name AS patient_name
            FROM contracts c
            INNER JOIN patients p ON p.id = c.patient_id
            ORDER BY c.start_date DESC
          `),
        ]);
        return json({ invoices: invoices.rows, contracts: contracts.rows });
      }

      if (user.role === 'family') {
        const [invoices, contracts] = await Promise.all([
          query(
            `SELECT i.*, p.full_name AS patient_name
             FROM invoices i
             INNER JOIN patients p ON p.id = i.patient_id
             INNER JOIN patient_assignments pa ON pa.patient_id = p.id
             WHERE pa.user_id = $1
             ORDER BY i.issue_date DESC`,
            [user.id]
          ),
          query(
            `SELECT c.*, p.full_name AS patient_name
             FROM contracts c
             INNER JOIN patients p ON p.id = c.patient_id
             INNER JOIN patient_assignments pa ON pa.patient_id = p.id
             WHERE pa.user_id = $1
             ORDER BY c.start_date DESC`,
            [user.id]
          ),
        ]);
        return json({ invoices: invoices.rows, contracts: contracts.rows });
      }

      return errorJson('No tenés permisos para ver facturación.', 403);
    }

    if (req.method === 'POST') {
      if (user.role !== 'admin') {
        return errorJson('Solo el administrador puede emitir facturas.', 403);
      }
      const b = await parseBody(req);
      const patientId = toInt(b.patient_id, 'Paciente');
      const amount = Number(b.amount);
      if (!Number.isFinite(amount) || amount <= 0) {
        return errorJson('Importe de factura inválido', 400);
      }
      const invoiceNumber = `FC-A-0001-${String(Math.floor(10000 + Math.random() * 89999))}`;
      const { rows: [invoice] } = await query(
        `INSERT INTO invoices (patient_id, invoice_number, billing_period, issue_date, due_date, amount, status, items)
         VALUES ($1,$2,$3,CURRENT_DATE,$4,$5,'pending',$6::jsonb)
         RETURNING *`,
        [
          patientId,
          invoiceNumber,
          b.billing_period || 'Período actual',
          b.due_date || new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10),
          amount,
          JSON.stringify(b.items || []),
        ]
      );
      await logAudit(user, 'CREATE_INVOICE', 'invoices', invoice.id, `Factura ${invoiceNumber} por $${amount}`);
      return json({ invoice }, 201);
    }

    if (req.method === 'PATCH') {
      if (user.role !== 'admin') {
        return errorJson('Solo el administrador puede actualizar facturas.', 403);
      }
      const b = await parseBody(req);
      const invId = toInt(b.id, 'Factura');
      const status = b.status === 'paid' ? 'paid' : b.status === 'overdue' ? 'overdue' : 'pending';
      const { rows: [invoice] } = await query(
        `UPDATE invoices
         SET status = $1,
             paid_at = CASE WHEN $1 = 'paid' THEN NOW() ELSE paid_at END,
             payment_method = COALESCE($2, payment_method)
         WHERE id = $3
         RETURNING *`,
        [status, b.payment_method || null, invId]
      );
      if (!invoice) return errorJson('Factura no encontrada', 404);
      await logAudit(user, 'UPDATE_INVOICE', 'invoices', invId, `Estado cambiado a ${status}`);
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
