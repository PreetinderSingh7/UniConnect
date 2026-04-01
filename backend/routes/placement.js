const express = require('express');
const router = express.Router();
const Placement = require('../models/Placement');
const { protect } = require('../middleware/auth');

router.use(protect);

// Students: get placements for their year
router.get('/', async (req, res) => {
  try {
    const { year } = req.user;
    const placements = await Placement.find({
      universityCode: req.user.universityCode,
      eligibleYears: { $in: [year] },
      status: { $in: ['active', 'upcoming'] },
    }).sort('-createdAt');
    res.json(placements);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

module.exports = router;