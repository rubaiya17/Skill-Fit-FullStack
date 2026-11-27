import Notification from "../models/Notification.js";
import { emitToUser } from "../socket/index.js";

export async function notifyUser(userId, title, message, link = "") {
  const notification = await Notification.create({
    user: userId,
    title,
    message,
    link,
  });
  emitToUser(userId, "notification", notification);
  return notification;
}
