/* FILE HEADER
 * AUTHOR: Harsh Sharma | CREATED: 02/20/2026
 * UPDATED: 02/20/2026 | BY: Harsh Sharma | COMMENTS: Centralized database abstraction for swappable backends.
 * FILE DESCRIPTION: Data access layer that isolates Mongoose specifics behind a simple API.
 */

import mongoose from "mongoose";
import Note from "../models/Note.js";
import User from "../models/User.js";

export default class Database {
  constructor({ uri, dbName } = {}) {
    this.uri = uri;
    this.dbName = dbName;
  }

  async connect() {
    if (!this.uri) throw new Error("Database URI is required.");
    await mongoose.connect(this.uri, { dbName: this.dbName });
  }

  async disconnect() {
    await mongoose.disconnect();
  }

  isValidId(id) {
    return mongoose.Types.ObjectId.isValid(id);
  }

  async findUserByUsername(username, options = {}) {
    const { lean = true, select = null } = options;
    let query = User.findOne({ username });
    if (select) query = query.select(select);
    return lean ? query.lean() : query;
  }

  async findUserById(userId, options = {}) {
    const { lean = true, select = null } = options;
    let query = User.findById(userId);
    if (select) query = query.select(select);
    return lean ? query.lean() : query;
  }

  async findUsersByIds(ids = [], options = {}) {
    if (!Array.isArray(ids) || !ids.length) return [];
    const { select = null } = options;
    let query = User.find({ _id: { $in: ids } });
    if (select) query = query.select(select);
    return query.lean();
  }

  async findUsersByUsernames(usernames = [], options = {}) {
    if (!Array.isArray(usernames) || !usernames.length) return [];
    const { select = null } = options;
    let query = User.find({ username: { $in: usernames } });
    if (select) query = query.select(select);
    return query.lean();
  }

  async createUser(data = {}) {
    const user = await User.create(data);
    return user?.toObject();
  }

  async updateUserById(userId, updates = {}) {
    return User.findByIdAndUpdate(userId, updates, {
      new: true,
      runValidators: true,
    }).lean();
  }

  async addReview(targetUsername, review) {
    const user = await User.findOne({ username: targetUsername });
    if (!user) return null;
    user.reviews = user.reviews || [];
    user.reviews.push(review);
    await user.save();
    return user.toObject();
  }

  async removeReview(targetUsername, reviewerUsername) {
    const user = await User.findOne({ username: targetUsername });
    if (!user) return null;
    const initial = Array.isArray(user.reviews) ? user.reviews.length : 0;
    user.reviews = (user.reviews || []).filter(
      (review) => review.author !== reviewerUsername,
    );
    if (user.reviews.length === initial) return false;
    await user.save();
    return true;
  }

  async listNotes(filter = {}, options = {}) {
    const { limit = null, offset = null } = options;
    let query = Note.find(filter).sort({ createdAt: -1 });
    const lim = Number(limit);
    const skip = Number(offset);
    if (Number.isInteger(lim) && lim > 0) {
      query = query.limit(lim);
    }
    if (Number.isInteger(skip) && skip >= 0) {
      query = query.skip(skip);
    }
    return query.lean();
  }

  async createNote(data = {}) {
    const note = await Note.create(data);
    return note?.toObject();
  }

  async getNoteById(id) {
    return Note.findById(id).lean();
  }

  async deleteNoteById(id) {
    const note = await Note.findById(id);
    if (!note) return false;
    await note.deleteOne();
    return true;
  }

  async deleteAllNotes() {
    const result = await Note.deleteMany({});
    return result.deletedCount || 0;
  }

  async findRecentNoteForUser({ ownerId, username }) {
    const filters = [];
    if (ownerId) filters.push({ ownerId });
    if (username) filters.push({ author: username });
    if (!filters.length) return null;

    const condition = filters.length === 1 ? filters[0] : { $or: filters };
    return Note.findOne(condition).sort({ createdAt: -1 }).lean();
  }
}
