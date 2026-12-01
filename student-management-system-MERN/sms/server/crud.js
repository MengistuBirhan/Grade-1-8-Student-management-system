const express = require('express'); const { Types } = require('mongoose');
const { protect, allow } = require('./auth');
const ALL = ['admin', 'teacher', 'student', 'parent'];
// scoped: students/parents only see rows linked to their own student record
module.exports = (Model, { read = ALL, write = ['admin'], scope, populate = '', sort = '-createdAt', pre } = {}) => {
  const r = express.Router(); r.use(protect);
  const own = (req) => (['student', 'parent'].includes(req.user.role) && scope ? { [scope]: req.user.student || new Types.ObjectId() } : {});
  r.get('/', allow(...read), async (req, res) => {
    const f = {};
    for (const [k, v] of Object.entries(req.query)) if (v) f[k] = v;
    Object.assign(f, own(req)); // applied last so a query string can never override it
    res.json(await Model.find(f).populate(populate).sort(sort).limit(1000));
  });
  r.post('/', allow(...write), async (req, res, next) => {
    try { const d = new Model(pre ? await pre(req) : req.body); await d.save(); res.status(201).json(await d.populate(populate)); } catch (e) { next(e); }
  });
  r.put('/:id', allow(...write), async (req, res, next) => {
    try { const d = await Model.findById(req.params.id); if (!d) return res.status(404).json({ message: 'Not found' });
      d.set(req.body); await d.save(); res.json(await d.populate(populate)); } catch (e) { next(e); }
  });
  r.delete('/:id', allow('admin'), async (req, res) => { await Model.findByIdAndDelete(req.params.id); res.json({ ok: true }); });
  return r;
};
