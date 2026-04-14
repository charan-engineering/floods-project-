let reportsDB = [];
let idCounter = 1;

exports.getReports = async (req, res) => {
  try {
    // Return reports sorted by newest first
    const sorted = [...reportsDB].reverse();
    res.json(sorted);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.createReport = async (req, res) => {
  try {
    const newReport = {
      _id: String(idCounter++),
      ...req.body,
      timestamp: new Date()
    };
    reportsDB.push(newReport);
    res.status(201).json(newReport);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
exports.deleteReport = async (req, res) => {
  try {
    reportsDB = reportsDB.filter(r => String(r._id) !== String(req.params.id));
    res.json({ success: true, message: 'Report deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.updateReport = async (req, res) => {
  try {
    const index = reportsDB.findIndex(r => r._id === req.params.id);
    if (index !== -1) {
      reportsDB[index] = { ...reportsDB[index], ...req.body };
      res.json(reportsDB[index]);
    } else {
      res.status(404).json({ error: 'Report not found' });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
