require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const app = express();
   const Doctor = require('./models/Doctor')
    const Patient = require('./models/Patient')
   const Consultation = require('./models/Consultation')

app.use(express.json())
          mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('MongoDB connected'))
  .catch(err => console.error('DB error', err))
app.post('/doctors', async (req, res) => {
     const doctor = await Doctor.create(req.body);
  res.status(201).json(doctor);
})
app.post('/patients', async (req, res) => {
  const patient = await Patient.create(req.body)
  res.status(201).json(patient)
})
app.post('/consultations', async (req, res) => {
  const { doctorId, patientId, notes } = req.body;

  const doctor = await Doctor.findById(doctorId);
  const patient = await Patient.findById(patientId);

  if (!doctor || !doctor.isActive)
    return res.status(400).json({ message: 'Inactive or invalid doctor' });
  if (!patient || !patient.isActive)
    return res.status(400).json({ message: 'Inactive or invalid patient' });

  const consultation = await Consultation.create({ doctorId, patientId, notes });
  res.status(201).json(consultation);
});

app.get('/doctors/:id/patients', async (req, res) => {
  const consultations = await Consultation.find({
    doctorId: req.params.id,
    isActive: true
  })
    .populate({
      path: 'patientId',
      select: 'name age gender',
      match: { isActive: true }
    })
       .sort({ consultedAt: -1 })
    .limit(10);

  const patients = consultations
    .filter(c => c.patientId)
    .map(c => c.patientId);

  res.json(patients);
});

app.get('/patients/:id/doctors', async (req, res) => {
  const consultations = await Consultation.find({
    patientId: req.params.id,
   isActive: true
  }).populate({
    path: 'doctorId',
      select: 'name specialization',
    match: { isActive: true }
  });

  const doctors = consultations
    .filter(c => c.doctorId)
    .map(c => c.doctorId);

  res.json(doctors);
})
app.get('/doctors/:id/consultations/count', async (req, res) => {
  const count = await Consultation.countDocuments({
    doctorId: req.params.id,
    isActive: true
  });
  res.json({ doctorId: req.params.id, consultationCount: count });
})
 
app.get('/patients', async (req, res) => {
     const { gender } = req.query;
  const patients = await Patient.find({
    gender,
    isActive: true
  });

  res.json(patients);
})
  app.get('/consultations/recent', async (req, res) => {
  const consultations = await Consultation.find({ isActive: true })
    .sort({ consultedAt: -1 })
    .limit(5)
    .populate('doctorId', 'name' )
    .populate('patientId', 'name');

  res.json(consultations);
})

app.delete('/doctors/:id', async (req, res) => {
     await Doctor.findByIdAndUpdate(req.params.id, { isActive: false })
    await Consultation.updateMany({ doctorId: req.params.id }, { isActive: false })
  res.json({ message: 'Doctor and consultations soft-deleted' })
})
app.delete('/patients/:id', async (req, res) => {
    await Patient.findByIdAndUpdate(req.params.id, { isActive: false })
     await Consultation.updateMany({ patientId: req.params.id }, { isActive: false })
  res.json({ message: 'Patient and consultations soft-deleted' })
})
app.listen(3000, () => {
  console.log('Server running on port 3000')
});
