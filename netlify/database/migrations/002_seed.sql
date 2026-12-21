-- Clan Salud — Datos simulados realistas (40 pacientes y 90 cuidadores)
-- Migración 002: Idempotente (solo se ejecuta si no hay usuarios cargados)
-- Contraseña de todas las cuentas demo: demo1234

DO $$
DECLARE
  v_hash TEXT := 'fc43b8e69be298f056773492f6555b24b16fd1b323f218b12ce19a8a327a97d6';
  v_admin_id INT;
  v_cg_demo_id INT;
  v_fam_demo_id INT;
  v_doc_demo_id INT;
  v_kin_demo_id INT;
  v_pat_elena INT;
  v_pat_roberto INT;
  v_pat_marta INT;
  v_pat_carlos INT;
  v_pat_beatriz INT;
  v_pat_hector INT;
  v_contract_id INT;
  i INT;
  v_day INT;
  v_pid INT;
  v_names_f TEXT[] := ARRAY['María','Lucía','Carolina','Florencia','Camila','Julieta','Valentina','Paula','Romina','Natalia','Gabriela','Verónica','Silvia','Andrea','Daniela'];
  v_names_m TEXT[] := ARRAY['Juan','Pedro','Diego','Matías','Nicolás','Lucas','Sergio','Pablo','Gustavo','Federico','Tomás','Agustín','Facundo','Ramiro','Sebastián'];
  v_last TEXT[] := ARRAY['González','Rodríguez','Gómez','Fernández','López','Díaz','Martínez','Pérez','García','Sánchez','Romero','Sosa','Torres','Álvarez','Ruiz','Benítez','Acosta','Medina','Herrera','Castro'];
  v_hoods TEXT[] := ARRAY['Palermo','Belgrano','Caballito','Recoleta','Almagro','Núñez','Villa Urquiza','Flores','Colegiales','San Telmo'];
  v_os TEXT[] := ARRAY['OSDE','Swiss Medical','PAMI','Galeno','IOMA','Medifé','Omint'];
  v_diag TEXT[] := ARRAY[
    'Hipertensión arterial controlada, artrosis leve',
    'Recuperación post-fractura de cadera, diabetes tipo 2',
    'Deterioro cognitivo leve, hipertensión arterial',
    'EPOC leve, rehabilitación respiratoria y marcha',
    'Secuela de ACV isquémico leve, kinesiología motora',
    'Insuficiencia cardíaca compensada, seguimiento diario'
  ];
  v_fname TEXT;
  v_lname TEXT;
  v_email TEXT;
  v_cuid INT;
  v_doc_ids INT[];
  v_kin_ids INT[];
  v_cg_ids INT[];
  v_pat_ids INT[];
BEGIN
  -- Evitar duplicar si ya está poblado
  IF EXISTS (SELECT 1 FROM users LIMIT 1) THEN
    RETURN;
  END IF;

  -- 1) 5 Usuarios Demo principales
  INSERT INTO users (email, password_hash, full_name, role, phone, license_number, specialty)
  VALUES ('admin@clansalud.demo', v_hash, 'Lic. Valeria Morales', 'admin', '+54 11 5550-0100', NULL, 'Coordinación General')
  RETURNING id INTO v_admin_id;

  INSERT INTO users (email, password_hash, full_name, role, phone, license_number, specialty)
  VALUES ('cuidador@clansalud.demo', v_hash, 'Sofía Benítez', 'caregiver', '+54 11 5550-0101', NULL, 'Cuidadora Domiciliaria')
  RETURNING id INTO v_cg_demo_id;

  INSERT INTO users (email, password_hash, full_name, role, phone, license_number, specialty)
  VALUES ('familiar@clansalud.demo', v_hash, 'Martín Fernández', 'family', '+54 11 5550-0102', NULL, 'Familiar responsable')
  RETURNING id INTO v_fam_demo_id;

  INSERT INTO users (email, password_hash, full_name, role, phone, license_number, specialty)
  VALUES ('medico@clansalud.demo', v_hash, 'Dr. Alejandro Quiroga', 'doctor', '+54 11 5550-0103', 'MN 142.890', 'Geriatría y Clínica Médica')
  RETURNING id INTO v_doc_demo_id;

  INSERT INTO users (email, password_hash, full_name, role, phone, license_number, specialty)
  VALUES ('kinesiologo@clansalud.demo', v_hash, 'Lic. Lucas Herrera', 'kinesiologist', '+54 11 5550-0104', 'MN 18.420', 'Kinesiología Gerontológica')
  RETURNING id INTO v_kin_demo_id;

  v_cg_ids := ARRAY[v_cg_demo_id];
  v_doc_ids := ARRAY[v_doc_demo_id];
  v_kin_ids := ARRAY[v_kin_demo_id];

  -- 2) 89 Cuidadores adicionales (total 90 cuidadores)
  FOR i IN 2..90 LOOP
    IF i % 2 = 0 THEN
      v_fname := v_names_f[(i % array_length(v_names_f,1)) + 1];
    ELSE
      v_fname := v_names_m[(i % array_length(v_names_m,1)) + 1];
    END IF;
    v_lname := v_last[((i * 3) % array_length(v_last,1)) + 1];
    v_email := 'cuidador' || i || '@clansalud.demo';
    INSERT INTO users (email, password_hash, full_name, role, phone, specialty)
    VALUES (v_email, v_hash, v_fname || ' ' || v_lname, 'caregiver', '+54 11 4' || lpad((100000 + i * 37)::text, 7, '0'), 'Cuidador/a Domiciliario/a')
    RETURNING id INTO v_cuid;
    v_cg_ids := array_append(v_cg_ids, v_cuid);
  END LOOP;

  -- 3) 3 Médicos adicionales + 3 Kinesiólogos adicionales + 5 Familiares adicionales
  FOR i IN 2..4 LOOP
    INSERT INTO users (email, password_hash, full_name, role, phone, license_number, specialty)
    VALUES (
      'medico' || i || '@clansalud.demo', v_hash,
      CASE i WHEN 2 THEN 'Dra. Mariana López' WHEN 3 THEN 'Dr. Ricardo Sosa' ELSE 'Dra. Patricia Gómez' END,
      'doctor', '+54 11 5551-000' || i, 'MN ' || (138000 + i * 1120)::text, 'Medicina Geriátrica'
    ) RETURNING id INTO v_cuid;
    v_doc_ids := array_append(v_doc_ids, v_cuid);
  END LOOP;

  FOR i IN 2..4 LOOP
    INSERT INTO users (email, password_hash, full_name, role, phone, license_number, specialty)
    VALUES (
      'kine' || i || '@clansalud.demo', v_hash,
      CASE i WHEN 2 THEN 'Lic. Julieta Romero' WHEN 3 THEN 'Lic. Tomás Díaz' ELSE 'Lic. Camila Acosta' END,
      'kinesiologist', '+54 11 5552-000' || i, 'MN ' || (17200 + i * 410)::text, 'Kinesiología Motora y Respiratoria'
    ) RETURNING id INTO v_cuid;
    v_kin_ids := array_append(v_kin_ids, v_cuid);
  END LOOP;

  FOR i IN 2..6 LOOP
    INSERT INTO users (email, password_hash, full_name, role, phone, specialty)
    VALUES (
      'familiar' || i || '@clansalud.demo', v_hash,
      v_names_f[(i % array_length(v_names_f,1)) + 1] || ' ' || v_last[(i * 2 % array_length(v_last,1)) + 1],
      'family', '+54 11 5553-000' || i, 'Familiar responsable'
    );
  END LOOP;

  -- 4) 6 Pacientes protagonistas
  INSERT INTO patients (full_name, dni, birth_date, address, neighborhood, health_insurance, plan_name, diagnoses, allergies, emergency_contact_name, emergency_contact_phone, mobility_level, status)
  VALUES ('Elena Rodríguez', '6.482.310', '1944-03-12', 'Av. Coronel Díaz 1940, Piso 4B', 'Palermo', 'OSDE', 'Plan Integral 40h', v_diag[1], 'Penicilina', 'Martín Fernández', '+54 11 5550-0102', 'Asistida con bastón', 'active')
  RETURNING id INTO v_pat_elena;

  INSERT INTO patients (full_name, dni, birth_date, address, neighborhood, health_insurance, plan_name, diagnoses, allergies, emergency_contact_name, emergency_contact_phone, mobility_level, status)
  VALUES ('Roberto Gómez', '5.910.442', '1947-08-24', 'Av. Cabildo 2450, Piso 7A', 'Belgrano', 'Swiss Medical', 'Plan Full 24/7', v_diag[2], 'Sin alergias conocidas', 'Laura Gómez', '+54 11 5554-1102', 'Andador asistido', 'active')
  RETURNING id INTO v_pat_roberto;

  INSERT INTO patients (full_name, dni, birth_date, address, neighborhood, health_insurance, plan_name, diagnoses, allergies, emergency_contact_name, emergency_contact_phone, mobility_level, status)
  VALUES ('Marta Sánchez', '7.102.885', '1942-11-05', 'Av. Rivadavia 5120, Piso 2C', 'Caballito', 'PAMI', 'Plan Día 30h', v_diag[3], 'Ibuprofeno', 'Andrea Sánchez', '+54 11 5554-2203', 'Supervisión de marcha', 'active')
  RETURNING id INTO v_pat_marta;

  INSERT INTO patients (full_name, dni, birth_date, address, neighborhood, health_insurance, plan_name, diagnoses, allergies, emergency_contact_name, emergency_contact_phone, mobility_level, status)
  VALUES ('Carlos Pereyra', '5.320.119', '1945-01-19', 'Av. Callao 1520, Piso 6', 'Recoleta', 'Galeno', 'Plan Integral 40h', v_diag[4], 'Sin alergias conocidas', 'Diego Pereyra', '+54 11 5554-3304', 'Asistida parcial', 'active')
  RETURNING id INTO v_pat_carlos;

  INSERT INTO patients (full_name, dni, birth_date, address, neighborhood, health_insurance, plan_name, diagnoses, allergies, emergency_contact_name, emergency_contact_phone, mobility_level, status)
  VALUES ('Beatriz Medina', '6.845.770', '1940-05-30', 'Av. Corrientes 4180, Piso 3A', 'Almagro', 'OSDE', 'Plan Full 48h', v_diag[5], 'Sulfa', 'Carolina Medina', '+54 11 5554-4405', 'Silla de ruedas / traslados', 'active')
  RETURNING id INTO v_pat_beatriz;

  INSERT INTO patients (full_name, dni, birth_date, address, neighborhood, health_insurance, plan_name, diagnoses, allergies, emergency_contact_name, emergency_contact_phone, mobility_level, status)
  VALUES ('Héctor Castro', '4.991.203', '1939-09-14', 'Av. Congreso 2890, Piso 1B', 'Núñez', 'Omint', 'Plan Integral 40h', v_diag[6], 'Sin alergias conocidas', 'Silvia Castro', '+54 11 5554-5506', 'Asistida parcial', 'active')
  RETURNING id INTO v_pat_hector;

  v_pat_ids := ARRAY[v_pat_elena, v_pat_roberto, v_pat_marta, v_pat_carlos, v_pat_beatriz, v_pat_hector];

  -- 5) 34 Pacientes adicionales (total 40 pacientes)
  FOR i IN 7..40 LOOP
    IF i % 2 = 0 THEN
      v_fname := v_names_f[(i % array_length(v_names_f,1)) + 1];
    ELSE
      v_fname := v_names_m[(i % array_length(v_names_m,1)) + 1];
    END IF;
    v_lname := v_last[((i * 5) % array_length(v_last,1)) + 1];
    INSERT INTO patients (full_name, dni, birth_date, address, neighborhood, health_insurance, plan_name, diagnoses, allergies, emergency_contact_name, emergency_contact_phone, mobility_level, status)
    VALUES (
      v_fname || ' ' || v_lname,
      (4 + (i % 4))::text || '.' || lpad((100 + i * 19)::text, 3, '0') || '.' || lpad((120 + i * 13)::text, 3, '0'),
      (DATE '1936-01-01' + ((i * 115) % 4500))::date,
      'Calle ' || v_hoods[(i % array_length(v_hoods,1)) + 1] || ' ' || (1000 + i * 45)::text,
      v_hoods[(i % array_length(v_hoods,1)) + 1],
      v_os[(i % array_length(v_os,1)) + 1],
      CASE WHEN i % 3 = 0 THEN 'Plan Full 48h' WHEN i % 3 = 1 THEN 'Plan Integral 40h' ELSE 'Plan Día 24h' END,
      v_diag[(i % array_length(v_diag,1)) + 1],
      CASE WHEN i % 5 = 0 THEN 'Penicilina' ELSE 'Sin alergias conocidas' END,
      'Familiar de ' || v_lname,
      '+54 11 56' || lpad((10000 + i * 97)::text, 6, '0'),
      CASE WHEN i % 4 = 0 THEN 'Independiente supervisada' WHEN i % 4 = 1 THEN 'Asistida con bastón' WHEN i % 4 = 2 THEN 'Andador asistido' ELSE 'Asistida parcial' END,
      CASE WHEN i = 39 THEN 'paused' ELSE 'active' END
    ) RETURNING id INTO v_pid;
    v_pat_ids := array_append(v_pat_ids, v_pid);
  END LOOP;

  -- 6) Asignaciones del equipo demo (RBAC real)
  -- Elena y Roberto asignados a las cuentas demo
  INSERT INTO patient_assignments (patient_id, user_id, assignment_role, relationship, is_primary) VALUES
    (v_pat_elena, v_cg_demo_id, 'caregiver', NULL, TRUE),
    (v_pat_elena, v_fam_demo_id, 'family', 'Hijo', TRUE),
    (v_pat_elena, v_doc_demo_id, 'doctor', NULL, TRUE),
    (v_pat_elena, v_kin_demo_id, 'kinesiologist', NULL, TRUE),
    (v_pat_roberto, v_cg_demo_id, 'caregiver', NULL, TRUE),
    (v_pat_roberto, v_doc_demo_id, 'doctor', NULL, TRUE),
    (v_pat_roberto, v_kin_demo_id, 'kinesiologist', NULL, TRUE),
    (v_pat_marta, v_doc_demo_id, 'doctor', NULL, TRUE),
    (v_pat_carlos, v_kin_demo_id, 'kinesiologist', NULL, TRUE);

  -- Distribuir el resto de cuidadores entre los 40 pacientes
  FOR i IN 1..40 LOOP
    INSERT INTO patient_assignments (patient_id, user_id, assignment_role, is_primary)
    VALUES (v_pat_ids[i], v_cg_ids[((i * 2) % 90) + 1], 'caregiver', FALSE)
    ON CONFLICT DO NOTHING;
    INSERT INTO patient_assignments (patient_id, user_id, assignment_role, is_primary)
    VALUES (v_pat_ids[i], v_doc_ids[(i % 4) + 1], 'doctor', FALSE)
    ON CONFLICT DO NOTHING;
  END LOOP;

  -- 7) Turnos pasados, de hoy y próximos
  INSERT INTO shifts (patient_id, professional_id, shift_type, start_time, end_time, status, notes) VALUES
    (v_pat_elena, v_cg_demo_id, 'caregiver', NOW() - INTERVAL '1 hour', NOW() + INTERVAL '5 hours', 'scheduled', 'Guardia mañana: control de PA y caminata corta.'),
    (v_pat_roberto, v_cg_demo_id, 'caregiver', NOW() + INTERVAL '1 day 2 hours', NOW() + INTERVAL '1 day 8 hours', 'scheduled', 'Guardia diurna habitual.'),
    (v_pat_elena, v_cg_demo_id, 'caregiver', NOW() - INTERVAL '1 day 4 hours', NOW() - INTERVAL '1 day' + INTERVAL '2 hours', 'completed', 'Turno completado sin novedades.'),
    (v_pat_elena, v_doc_demo_id, 'medical_visit', NOW() + INTERVAL '3 hours', NOW() + INTERVAL '4 hours', 'scheduled', 'Control de presión arterial por alerta reciente.'),
    (v_pat_roberto, v_doc_demo_id, 'medical_visit', NOW() + INTERVAL '1 day 4 hours', NOW() + INTERVAL '1 day 5 hours', 'scheduled', 'Seguimiento post-fractura de cadera.'),
    (v_pat_marta, v_doc_demo_id, 'medical_visit', NOW() + INTERVAL '2 days 2 hours', NOW() + INTERVAL '2 days 3 hours', 'scheduled', 'Evaluación clínica mensual.'),
    (v_pat_elena, v_kin_demo_id, 'kinesiology', NOW() + INTERVAL '5 hours', NOW() + INTERVAL '6 hours', 'scheduled', 'Sesión de movilidad y equilibrio.'),
    (v_pat_roberto, v_kin_demo_id, 'kinesiology', NOW() + INTERVAL '1 day 6 hours', NOW() + INTERVAL '1 day 7 hours', 'scheduled', 'Marcha con andador y fortalecimiento.'),
    (v_pat_carlos, v_kin_demo_id, 'kinesiology', NOW() - INTERVAL '1 day 3 hours', NOW() - INTERVAL '1 day 2 hours', 'completed', 'Kinesiología respiratoria.');

  -- 8) 14 días de signos vitales para Elena y Roberto (incluyendo 1 alerta reciente en Elena)
  FOR v_day IN REVERSE 13..1 LOOP
    INSERT INTO vital_signs (patient_id, recorded_by, recorded_at, systolic, diastolic, heart_rate, temperature, oxygen_sat, glucose, is_alert, alert_reason, notes)
    VALUES (
      v_pat_elena, v_cg_demo_id, NOW() - (v_day || ' days')::interval,
      124 + (v_day % 12), 76 + (v_day % 7), 70 + (v_day % 9),
      36.3 + ((v_day % 4) * 0.1), 96 + (v_day % 3), 102 + (v_day * 2 % 18),
      FALSE, NULL, 'Control diario matinal'
    );
    INSERT INTO vital_signs (patient_id, recorded_by, recorded_at, systolic, diastolic, heart_rate, temperature, oxygen_sat, glucose, is_alert, alert_reason, notes)
    VALUES (
      v_pat_roberto, v_cg_demo_id, NOW() - (v_day || ' days')::interval,
      128 + (v_day % 10), 78 + (v_day % 6), 74 + (v_day % 8),
      36.4 + ((v_day % 3) * 0.1), 95 + (v_day % 3), 118 + (v_day * 3 % 25),
      FALSE, NULL, 'Control vespertino'
    );
  END LOOP;

  -- Lectura con alerta activa hoy para Elena
  INSERT INTO vital_signs (patient_id, recorded_by, recorded_at, systolic, diastolic, heart_rate, temperature, oxygen_sat, glucose, is_alert, alert_reason, notes)
  VALUES (
    v_pat_elena, v_cg_demo_id, NOW() - INTERVAL '25 minutes',
    158, 94, 86, 36.7, 96, 114,
    TRUE, 'Presión arterial elevada (158/94 mmHg)',
    'Se repitió la toma tras 10 minutos de reposo. Se notificó al Dr. Quiroga.'
  );

  -- 9) Evoluciones clínicas (diarias, médicas y kinesiológicas)
  INSERT INTO clinical_notes (patient_id, author_id, note_type, title, summary, details, created_at) VALUES
    (v_pat_elena, v_cg_demo_id, 'caregiver_daily', 'Evolución diaria de cuidado',
     'Buen ánimo durante toda la mañana. Desayuno y almuerzo completos, hidratación adecuada. Se administró Losartán 50 mg en horario.',
     '{"estado_animo":"Tranquila y animada","alimentacion":"Completa","hidratacion":"1.5 L","higiene":"Realizada","medicacion_administrada":"Sí"}'::jsonb,
     NOW() - INTERVAL '3 hours'),
    (v_pat_elena, v_doc_demo_id, 'medical', 'Control clínico mensual',
     'Paciente estable, buen estado general. Continuar esquema antihipertensivo actual y control domiciliario de presión arterial 2 veces por día.',
     '{"motivo":"Control mensual","examen_fisico":"Lúcida, orientada, murmullo vesicular conservado","diagnostico":"HTA controlada"}'::jsonb,
     NOW() - INTERVAL '3 days'),
    (v_pat_elena, v_kin_demo_id, 'kinesiology', 'Sesión: Kinesiología motora',
     'Excelente tolerancia a ejercicios de equilibrio estático y caminata asistida de 15 minutos con bastón. Sin disnea ni mareos.',
     '{"tipo_terapia":"Kinesiología motora","duracion_min":45,"dolor_eva":2,"progreso_movilidad":"Mejoría leve","ejercicios":"Bipedestación, equilibrio, marcha asistida"}'::jsonb,
     NOW() - INTERVAL '2 days'),
    (v_pat_roberto, v_kin_demo_id, 'kinesiology', 'Sesión: Reeducación de marcha',
     'Avance sostenido en descarga de peso sobre cadera derecha. Dolor referido EVA 3/10 al iniciar, cede a 1/10 al finalizar.',
     '{"tipo_terapia":"Reeducación de marcha","duracion_min":50,"dolor_eva":3,"progreso_movilidad":"Excelente progreso","ejercicios":"Fortalecimiento cuádriceps y marcha con andador"}'::jsonb,
     NOW() - INTERVAL '1 day');

  -- 10) Indicaciones médicas activas
  INSERT INTO medical_orders (patient_id, doctor_id, category, title, dosage, schedule, instructions, status) VALUES
    (v_pat_elena, v_doc_demo_id, 'medication', 'Losartán 50 mg', '1 comprimido', '08:00 hs', 'Administrar con vaso de agua antes del desayuno. Registrar presión previa.', 'active'),
    (v_pat_elena, v_doc_demo_id, 'care', 'Control de presión arterial', '2 tomas diarias', '08:00 y 20:00 hs', 'En reposo 10 min previos. Avisar si sistólica >= 145 mmHg.', 'active'),
    (v_pat_elena, v_doc_demo_id, 'diet', 'Dieta hiposódica', 'Sin sal agregada', 'Todas las comidas', 'Priorizar hidratación 1.5 L/día y verduras frescas.', 'active'),
    (v_pat_roberto, v_doc_demo_id, 'medication', 'Metformina 850 mg', '1 comprimido', 'Con almuerzo y cena', 'No saltear comidas. Controlar glucemia si refiere mareos.', 'active');

  -- 11) Documentación médica
  INSERT INTO medical_documents (patient_id, uploaded_by, doc_type, title, issued_date, summary, content_body) VALUES
    (v_pat_elena, v_doc_demo_id, 'prescription', 'Receta Losartán 50 mg x 30 comp.', CURRENT_DATE - 10,
     'Prescripción mensual renovada para control de hipertensión arterial.',
     E'Rp/\nLosartán potásico 50 mg — 1 caja por 30 comprimidos.\nIndicación: 1 comprimido vía oral cada mañana (08:00 hs).\n\nDiagnóstico: I10 Hipertensión esencial primaria.\nFirma: Dr. Alejandro Quiroga — MN 142.890'),
    (v_pat_elena, v_doc_demo_id, 'study', 'Laboratorio de control trimestral', CURRENT_DATE - 21,
     'Hemograma normal, función renal conservada, ionograma en parámetros esperados.',
     E'RESUMEN DE LABORATORIO:\n- Hemoglobina: 13.1 g/dL (Normal)\n- Glucemia en ayunas: 102 mg/dL (Normal)\n- Creatinina: 0.9 mg/dL (Normal)\n- Sodio / Potasio: 140 / 4.2 mEq/L (Normal)\n- Colesterol total: 184 mg/dL\n\nConclusión: Parámetros estables, continuar seguimiento habitual.');

  -- 12) Contratos y Facturación (4 meses para Elena + facturas adicionales)
  INSERT INTO contracts (patient_id, family_user_id, contract_number, plan_name, hours_per_week, monthly_fee, start_date, end_date, status, terms_summary)
  VALUES (
    v_pat_elena, v_fam_demo_id, 'CS-2026-0014', 'Plan Integral 40h (Lunes a Viernes)', 40, 485000,
    CURRENT_DATE - 180, CURRENT_DATE + 185, 'active',
    'El presente contrato cubre la prestación de cuidado domiciliario integral de adultos mayores (40 horas semanales), coordinación de equipo interdisciplinario (médico geriatra y kinesiólogo) y acceso digital a evoluciones, signos vitales y documentación mediante la plataforma Clan Salud.'
  ) RETURNING id INTO v_contract_id;

  INSERT INTO invoices (contract_id, patient_id, invoice_number, billing_period, issue_date, due_date, amount, status, paid_at, payment_method, items) VALUES
    (v_contract_id, v_pat_elena, 'FC-A-0001-00104', 'Septiembre 2026', DATE '2026-09-01', DATE '2026-09-10', 460000, 'paid', NOW() - INTERVAL '95 days', 'Transferencia bancaria', '[{"description":"Plan Integral 40h - Septiembre 2026","quantity":1,"unit_price":460000,"total":460000}]'::jsonb),
    (v_contract_id, v_pat_elena, 'FC-A-0001-00138', 'Octubre 2026', DATE '2026-10-01', DATE '2026-10-10', 460000, 'paid', NOW() - INTERVAL '64 days', 'Débito automático', '[{"description":"Plan Integral 40h - Octubre 2026","quantity":1,"unit_price":460000,"total":460000}]'::jsonb),
    (v_contract_id, v_pat_elena, 'FC-A-0001-00172', 'Noviembre 2026', DATE '2026-11-01', DATE '2026-11-10', 485000, 'overdue', NULL, NULL, '[{"description":"Plan Integral 40h - Noviembre 2026","quantity":1,"unit_price":485000,"total":485000}]'::jsonb),
    (v_contract_id, v_pat_elena, 'FC-A-0001-00205', 'Diciembre 2026', DATE '2026-12-01', DATE '2026-12-28', 485000, 'pending', NULL, NULL, '[{"description":"Plan Integral 40h - Diciembre 2026","quantity":1,"unit_price":485000,"total":485000}]'::jsonb),
    (NULL, v_pat_roberto, 'FC-A-0001-00206', 'Diciembre 2026', DATE '2026-12-01', DATE '2026-12-10', 690000, 'paid', NOW() - INTERVAL '10 days', 'Transferencia bancaria', '[{"description":"Plan Full 24/7 - Diciembre 2026","quantity":1,"unit_price":690000,"total":690000}]'::jsonb),
    (NULL, v_pat_marta, 'FC-A-0001-00207', 'Diciembre 2026', DATE '2026-12-01', DATE '2026-12-15', 390000, 'paid', NOW() - INTERVAL '5 days', 'OS / Copago', '[{"description":"Plan Día 30h - Diciembre 2026","quantity":1,"unit_price":390000,"total":390000}]'::jsonb);

  -- 13) Notificaciones iniciales (alerta de PA de Elena + avisos)
  INSERT INTO notifications (recipient_user_id, recipient_role, patient_id, severity, title, message, is_read, created_by) VALUES
    (NULL, 'admin', v_pat_elena, 'warning', 'Presión arterial elevada', 'Elena Rodríguez registró 158/94 mmHg en el control de hace 25 min.', FALSE, v_cg_demo_id),
    (v_doc_demo_id, 'doctor', v_pat_elena, 'warning', 'Alerta de signos vitales', 'Elena Rodríguez: Presión arterial elevada (158/94 mmHg).', FALSE, v_cg_demo_id),
    (NULL, 'caregiver', NULL, 'info', 'Actualización de protocolo', 'Recordar completar la evolución diaria y check-out antes de finalizar cada guardia.', FALSE, v_admin_id),
    (v_fam_demo_id, 'family', v_pat_elena, 'info', 'Nueva receta disponible', 'El Dr. Alejandro Quiroga subió la receta mensual de Losartán 50 mg.', FALSE, v_doc_demo_id);

  -- 14) Auditoría inicial
  INSERT INTO audit_logs (user_id, user_name, user_role, action, entity_type, entity_id, details) VALUES
    (v_cg_demo_id, 'Sofía Benítez', 'caregiver', 'CREATE_VITAL', 'vital_signs', v_pat_elena::text, 'Registro de PA 158/94 mmHg (alerta disparada) para Elena Rodríguez'),
    (v_doc_demo_id, 'Dr. Alejandro Quiroga', 'doctor', 'CREATE_DOCUMENT', 'medical_documents', v_pat_elena::text, 'Carga de receta mensual Losartán 50 mg'),
    (v_kin_demo_id, 'Lic. Lucas Herrera', 'kinesiologist', 'CREATE_NOTE', 'clinical_notes', v_pat_roberto::text, 'Registro de sesión de reeducación de marcha (EVA 3/10)'),
    (v_admin_id, 'Lic. Valeria Morales', 'admin', 'SEED_DEMO', 'system', NULL, 'Inicialización de demo Clan Salud: 40 pacientes y 90 cuidadores.');
END $$;
