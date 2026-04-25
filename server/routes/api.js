const express = require('express');
const router = express.Router();
const {
  getAllServices,
  getServiceById,
  addService,
  saveService,
  hireService,
  getSavedServices,
  getHiredServices,
  getCategories,
  getStats
} = require('../controllers/servicesController');

// Services
router.get('/services', getAllServices);
router.get('/services/:id', getServiceById);
router.post('/services', addService);

// User actions
router.post('/save', saveService);
router.post('/hire', hireService);

// Dashboard data
router.get('/saved', getSavedServices);
router.get('/hired', getHiredServices);

// Utility
router.get('/categories', getCategories);
router.get('/stats', getStats);

module.exports = router;
