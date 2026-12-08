/*
 * lib/messages/receipts.js
 *
 * Delivery and read receipts for Messages (components/student/MessagesClient.js).
 * A message is "Delivered" once it is saved (the API only returns stored
 * messages) and "Read" once the recipient opens the conversation, which
 * records a row in message_read_receipts. Only the recipient can add that row
 * (POST /api/conversations/[id]/read ignores the reader's own messages).
 */

/** "Read", "Delivered", or null for messages the current user received. */
export function receiptLabel(message, currentUserId) {
  if (!currentUserId || message.sender_id !== currentUserId) return null;
  return message.read_receipt ? "Read" : "Delivered";
}

/** Badge text for an unread count: "" when none, "99+" past 99. */
export function unreadBadge(count) {
  const n = Number(count) || 0;
  if (n <= 0) return "";
  return n > 99 ? "99+" : String(n);
}
