CREATE TYPE user_role AS ENUM ('PATIENT', 'DOCTOR');

ALTER TABLE users
ADD COLUMN role user_role NOT NULL DEFAULT 'PATIENT';

CREATE TABLE doctor_patients (
  doctor_id UUID NOT NULL,
  patient_id UUID NOT NULL,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (doctor_id, patient_id),
  CONSTRAINT fk_doctor_patients_doctor
    FOREIGN KEY (doctor_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_doctor_patients_patient
    FOREIGN KEY (patient_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT chk_doctor_not_self CHECK (doctor_id <> patient_id)
);

CREATE INDEX doctor_patients_doctor_idx ON doctor_patients (doctor_id);
CREATE INDEX doctor_patients_patient_idx ON doctor_patients (patient_id);

