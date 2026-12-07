import { test } from "node:test";
import assert from "node:assert/strict";
import { receiptLabel, unreadBadge } from "../lib/messages/receipts.js";

test("sent messages show Delivered until the recipient reads them", () => {
  assert.equal(receiptLabel({ sender_id: "me", read_receipt: null }, "me"), "Delivered");
  assert.equal(receiptLabel({ sender_id: "me", read_receipt: { read_at: "2026-12-06T10:00:00Z" } }, "me"), "Read");
});

test("received messages and signed-out views show no receipt", () => {
  assert.equal(receiptLabel({ sender_id: "them", read_receipt: null }, "me"), null);
  assert.equal(receiptLabel({ sender_id: "me", read_receipt: null }, null), null);
});

test("unread badges count messages and cap at 99+", () => {
  assert.equal(unreadBadge(0), "");
  assert.equal(unreadBadge(undefined), "");
  assert.equal(unreadBadge(1), "1");
  assert.equal(unreadBadge(3), "3");
  assert.equal(unreadBadge(120), "99+");
});
