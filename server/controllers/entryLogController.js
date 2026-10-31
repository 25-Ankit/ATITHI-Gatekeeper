import * as entryLogService from '../services/entryLogService.js';
import { success } from '../utils/response.js';

export async function listGuardEntriesHandler(req, res, next) {
  try {
    const entries = await entryLogService.listGuardEntries(req.user, req.query);
    return success(res, entries);
  } catch (err) {
    next(err);
  }
}

export async function checkOutVisitorHandler(req, res, next) {
  try {
    const entry = await entryLogService.checkOutVisitor(req.user, req.params.id);
    return success(res, entry);
  } catch (err) {
    next(err);
  }
}

export async function createManualEntryHandler(req, res, next) {
  try {
    const entry = await entryLogService.createManualEntry(req.user, req.body);
    return success(res, entry, 201);
  } catch (err) {
    next(err);
  }
}

export async function listAdminEntriesHandler(req, res, next) {
  try {
    const entries = await entryLogService.listAdminEntries(req.query);
    return success(res, entries);
  } catch (err) {
    next(err);
  }
}

export async function listResidentEntriesHandler(req, res, next) {
  try {
    const entries = await entryLogService.listResidentEntries(req.user._id, req.query);
    return success(res, entries);
  } catch (err) {
    next(err);
  }
}

export async function getAdminAnalyticsHandler(_req, res, next) {
  try {
    const analytics = await entryLogService.getAdminAnalytics();
    return success(res, analytics);
  } catch (err) {
    next(err);
  }
}

export async function exportAdminEntriesCsvHandler(req, res, next) {
  try {
    const csv = await entryLogService.exportAdminEntriesCsv(req.query);
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="atithi-entry-logs.csv"');
    return res.status(200).send(csv);
  } catch (err) {
    next(err);
  }
}
