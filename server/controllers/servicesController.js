const { v4: uuidv4 } = require('uuid');
const fs = require('fs');
const path = require('path');

// Load initial data
const dataPath = path.join(__dirname, '../data/services.json');
let { services } = JSON.parse(fs.readFileSync(dataPath, 'utf-8'));

// In-memory stores
let savedServices = [];
let hiredServices = [];

// ─── GET ALL SERVICES ────────────────────────────────────────────────────────
const getAllServices = (req, res) => {
  try {
    let result = [...services];
    const { search, category, minPrice, maxPrice, minRating, sort } = req.query;

    // Search by title or tags
    if (search && search.trim()) {
      const q = search.toLowerCase().trim();
      result = result.filter(s =>
        s.title.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q) ||
        s.tags.some(t => t.toLowerCase().includes(q)) ||
        s.category.toLowerCase().includes(q)
      );
    }

    // Filter by category
    if (category && category !== 'all') {
      result = result.filter(s => s.category.toLowerCase() === category.toLowerCase());
    }

    // Filter by price range
    if (minPrice !== undefined) {
      result = result.filter(s => s.price >= Number(minPrice));
    }
    if (maxPrice !== undefined) {
      result = result.filter(s => s.price <= Number(maxPrice));
    }

    // Filter by minimum rating
    if (minRating !== undefined) {
      result = result.filter(s => s.rating >= Number(minRating));
    }

    // Sort
    if (sort) {
      switch (sort) {
        case 'price_asc':  result.sort((a, b) => a.price - b.price); break;
        case 'price_desc': result.sort((a, b) => b.price - a.price); break;
        case 'rating':     result.sort((a, b) => b.rating - a.rating); break;
        case 'reviews':    result.sort((a, b) => b.reviewCount - a.reviewCount); break;
        case 'delivery':   result.sort((a, b) => a.deliveryTime - b.deliveryTime); break;
        default: break;
      }
    }

    res.status(200).json({
      success: true,
      count: result.length,
      data: result
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
};

// ─── GET SINGLE SERVICE ──────────────────────────────────────────────────────
const getServiceById = (req, res) => {
  try {
    const { id } = req.params;
    const service = services.find(s => s.id === id);

    if (!service) {
      return res.status(404).json({ success: false, message: `Service with id '${id}' not found` });
    }

    // Enrich with saved/hired status
    const enriched = {
      ...service,
      isSaved: savedServices.some(s => s.serviceId === id),
      isHired: hiredServices.some(h => h.serviceId === id)
    };

    res.status(200).json({ success: true, data: enriched });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
};

// ─── ADD NEW SERVICE ─────────────────────────────────────────────────────────
const addService = (req, res) => {
  try {
    const { title, category, description, price, deliveryTime, seller, tags } = req.body;

    // Validate required fields
    const missing = [];
    if (!title) missing.push('title');
    if (!category) missing.push('category');
    if (!description) missing.push('description');
    if (price === undefined) missing.push('price');
    if (!deliveryTime) missing.push('deliveryTime');

    if (missing.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields',
        missing
      });
    }

    if (typeof price !== 'number' || price < 0) {
      return res.status(400).json({ success: false, message: 'Price must be a non-negative number' });
    }

    const newService = {
      id: `s${uuidv4().slice(0, 6)}`,
      title: title.trim(),
      category,
      subcategory: req.body.subcategory || category,
      description: description.trim(),
      price: Number(price),
      deliveryTime: Number(deliveryTime),
      rating: 0,
      reviewCount: 0,
      seller: seller || { name: 'Anonymous', avatar: 'AN', level: 'New', country: 'Unknown', completedOrders: 0 },
      tags: Array.isArray(tags) ? tags : [],
      image: req.body.image || 'default',
      featured: false,
      skills: req.body.skills || [],
      createdAt: new Date().toISOString()
    };

    services.push(newService);

    res.status(201).json({
      success: true,
      message: 'Service created successfully',
      data: newService
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
};

// ─── SAVE A SERVICE ──────────────────────────────────────────────────────────
const saveService = (req, res) => {
  try {
    const { serviceId } = req.body;

    if (!serviceId) {
      return res.status(400).json({ success: false, message: 'serviceId is required' });
    }

    const service = services.find(s => s.id === serviceId);
    if (!service) {
      return res.status(404).json({ success: false, message: `Service '${serviceId}' not found` });
    }

    // Toggle: remove if already saved
    const existingIndex = savedServices.findIndex(s => s.serviceId === serviceId);
    if (existingIndex !== -1) {
      savedServices.splice(existingIndex, 1);
      return res.status(200).json({ success: true, message: 'Service removed from saved', saved: false });
    }

    const savedEntry = {
      id: uuidv4(),
      serviceId,
      savedAt: new Date().toISOString(),
      service: { id: service.id, title: service.title, price: service.price, category: service.category, rating: service.rating, seller: service.seller, image: service.image, deliveryTime: service.deliveryTime, reviewCount: service.reviewCount }
    };

    savedServices.push(savedEntry);
    res.status(200).json({ success: true, message: 'Service saved successfully', saved: true, data: savedEntry });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
};

// ─── HIRE A SERVICE ──────────────────────────────────────────────────────────
const hireService = (req, res) => {
  try {
    const { serviceId, requirements, budget } = req.body;

    if (!serviceId) {
      return res.status(400).json({ success: false, message: 'serviceId is required' });
    }

    const service = services.find(s => s.id === serviceId);
    if (!service) {
      return res.status(404).json({ success: false, message: `Service '${serviceId}' not found` });
    }

    // Check if already hired
    if (hiredServices.some(h => h.serviceId === serviceId)) {
      return res.status(409).json({ success: false, message: 'You have already hired this service' });
    }

    const hiredEntry = {
      id: uuidv4(),
      serviceId,
      requirements: requirements || '',
      agreedPrice: budget || service.price,
      status: 'pending',
      hiredAt: new Date().toISOString(),
      expectedDelivery: new Date(Date.now() + service.deliveryTime * 86400000).toISOString(),
      service: { id: service.id, title: service.title, price: service.price, category: service.category, rating: service.rating, seller: service.seller, image: service.image, deliveryTime: service.deliveryTime }
    };

    hiredServices.push(hiredEntry);
    res.status(200).json({ success: true, message: 'Service hired successfully!', data: hiredEntry });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
};

// ─── GET SAVED SERVICES ──────────────────────────────────────────────────────
const getSavedServices = (req, res) => {
  try {
    res.status(200).json({
      success: true,
      count: savedServices.length,
      data: savedServices
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
};

// ─── GET HIRED SERVICES ──────────────────────────────────────────────────────
const getHiredServices = (req, res) => {
  try {
    res.status(200).json({
      success: true,
      count: hiredServices.length,
      data: hiredServices
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
};

// ─── GET CATEGORIES ──────────────────────────────────────────────────────────
const getCategories = (req, res) => {
  try {
    const categories = [...new Set(services.map(s => s.category))].map(cat => ({
      name: cat,
      count: services.filter(s => s.category === cat).length
    }));
    res.status(200).json({ success: true, data: categories });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
};

// ─── GET STATS ───────────────────────────────────────────────────────────────
const getStats = (req, res) => {
  try {
    res.status(200).json({
      success: true,
      data: {
        totalServices: services.length,
        savedCount: savedServices.length,
        hiredCount: hiredServices.length,
        categories: [...new Set(services.map(s => s.category))].length,
        totalSpent: hiredServices.reduce((sum, h) => sum + h.agreedPrice, 0)
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
};

module.exports = {
  getAllServices,
  getServiceById,
  addService,
  saveService,
  hireService,
  getSavedServices,
  getHiredServices,
  getCategories,
  getStats
};
