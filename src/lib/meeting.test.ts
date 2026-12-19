import { test } from "node:test";
import assert from "node:assert/strict";
import { fairMeetingPoint, haversineKm, roundPoint } from "./meeting.ts";

test("haversine matches a known distance", () => {
  // Tehran Azadi Tower to Milad Tower is about 5.9 km in a straight line.
  const d = haversineKm({ lat: 35.6997, lng: 51.3381 }, { lat: 35.7448, lng: 51.3753 });
  assert.ok(d > 5.6 && d < 6.2, String(d));
});

test("two people meet halfway", () => {
  const a = { lat: 29.6, lng: 52.5 }, b = { lat: 29.64, lng: 52.5 };
  const m = fairMeetingPoint([a, b]);
  assert.ok(Math.abs(haversineKm(a, m) - haversineKm(b, m)) < 0.05);
});

test("a crowd on one side does not drag the point away from the one far-off person", () => {
  const near = [{ lat: 29.6, lng: 52.5 }, { lat: 29.601, lng: 52.5 }, { lat: 29.6, lng: 52.501 }];
  const far = { lat: 29.66, lng: 52.5 };
  const m = fairMeetingPoint([...near, far]);
  const centroid = { lat: (29.6 * 2 + 29.601 + 29.66) / 4, lng: 52.50025 };
  const worst = (p: { lat: number; lng: number }) => Math.max(...[...near, far].map((s) => haversineKm(s, p)));
  assert.ok(worst(m) < worst(centroid), "the fair point has a shorter longest trip than the plain midpoint");
});

test("one start point is returned as is, and start points are rounded to about 500 m", () => {
  assert.deepEqual(fairMeetingPoint([{ lat: 1, lng: 2 }]), { lat: 1, lng: 2 });
  assert.deepEqual(roundPoint({ lat: 29.61234, lng: 52.54871 }), { lat: 29.61, lng: 52.55 });
});
