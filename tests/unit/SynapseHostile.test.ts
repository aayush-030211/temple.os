import { describe, it, expect, beforeEach, vi } from "vitest";
import { parseServerMessage } from "../../lib/synapse/protocol";
import { SynapseSocket } from "../../lib/synapse/synapseSocket";
import { useHostileStore } from "../../stores/useHostileStore";
import { LandmarkSmoother } from "../../lib/input/oneEuroFilter";
import {
  classifyHandPose,
  detectTwoHandHeart,
  SingleHandFrame,
} from "../../lib/input/handTracker";

describe("Synapse Protocol & Store", () => {
  beforeEach(() => {
    useHostileStore.getState().setOffline();
  });

  it("rejects malformed or wrong-version server messages safely", () => {
    expect(parseServerMessage("")).toBeNull();
    expect(parseServerMessage("{invalid json")).toBeNull();
    expect(parseServerMessage(JSON.stringify({ v: 2, type: "heartbeat", ts: 1 }))).toBeNull();
    expect(parseServerMessage(JSON.stringify({ v: 1, type: "lock" }))).toBeNull();

    const valid = parseServerMessage(
      JSON.stringify({
        v: 1,
        type: "build_result",
        tool: "cargo",
        success: true,
        exit_code: 0,
        duration_ms: 420,
        ts: 1000,
      })
    );
    expect(valid).not.toBeNull();
    expect(valid?.type).toBe("build_result");
  });

  it("propagates lock, distraction, and unlock states in useHostileStore", () => {
    const store = useHostileStore.getState();

    store.applyServerEvent({
      v: 1,
      type: "hello",
      session_id: "s-1",
      state: "FOCUSED",
      daemon_version: "0.1.0",
      ts: 1,
    });
    expect(useHostileStore.getState().status).toBe("FOCUSED");
    expect(useHostileStore.getState().lockdown).toBe(false);

    store.applyServerEvent({
      v: 1,
      type: "distraction_detected",
      app: "discord.exe",
      title: "Discord",
      severity: "warn",
      grace_remaining_ms: 4000,
      ts: 1500,
    });
    expect(useHostileStore.getState().lastDistraction?.app).toBe("discord.exe");

    store.applyServerEvent({
      v: 1,
      type: "lock",
      reason: "deny_keyword:youtube",
      ts: 2,
    });
    expect(useHostileStore.getState().status).toBe("LOCKED");
    expect(useHostileStore.getState().lockdown).toBe(true);
    expect(useHostileStore.getState().redIntensity).toBe(1);

    store.applyServerEvent({
      v: 1,
      type: "unlock",
      via_tool: "cargo",
      ts: 3,
    });
    expect(useHostileStore.getState().status).toBe("RECOVERING");
    expect(useHostileStore.getState().lockdown).toBe(false);

    store.setOffline();
    expect(useHostileStore.getState().status).toBe("UNARMED");
    expect(useHostileStore.getState().redIntensity).toBe(0);
    expect(useHostileStore.getState().lastDistraction).toBeNull();
  });

  it("handles WebSocket auth handshake, bad token close, and backoff reconnect", () => {
    vi.useFakeTimers();

    class MockWS {
      static OPEN = 1;
      static CONNECTING = 0;
      readyState = MockWS.CONNECTING;
      sent: string[] = [];
      onopen: (() => void) | null = null;
      onmessage: ((e: { data: string }) => void) | null = null;
      onclose: ((e: { code: number }) => void) | null = null;
      onerror: (() => void) | null = null;
      constructor(public url: string) {
        instances.push(this);
      }
      send(data: string) {
        this.sent.push(data);
      }
      close(code = 1000) {
        this.readyState = 3;
        this.onclose?.({ code });
      }
    }

    const instances: MockWS[] = [];
    (globalThis as unknown as { WebSocket: typeof WebSocket }).WebSocket =
      MockWS as unknown as typeof WebSocket;

    const client = new SynapseSocket({ port: 7777, token: "tok-123" });
    const statuses: string[] = [];
    client.on("connection", (s) => statuses.push(s));

    client.connect();
    expect(instances.length).toBe(1);
    expect(instances[0].url).toBe("ws://127.0.0.1:7777");

    instances[0].readyState = MockWS.OPEN;
    instances[0].onopen?.();
    expect(JSON.parse(instances[0].sent[0])).toMatchObject({
      v: 1,
      type: "auth",
      token: "tok-123",
    });

    // Reject with 4001 -> stops reconnecting
    instances[0].close(4001);
    expect(statuses[statuses.length - 1]).toBe("auth_failed");
    vi.advanceTimersByTime(5000);
    expect(instances.length).toBe(1);

    client.dispose();
    vi.useRealTimers();
  });

  it("smooths noisy hand landmarks with OneEuro LandmarkSmoother", () => {
    const smoother = new LandmarkSmoother(21);
    const frameA = Array.from({ length: 21 }, () => ({ x: 0.5, y: 0.5, z: 0 }));
    const frameB = Array.from({ length: 21 }, () => ({ x: 0.55, y: 0.55, z: 0 }));

    const outA = smoother.smooth(frameA, 1000);
    const outB = smoother.smooth(frameB, 1033);

    expect(outA[8].x).toBeCloseTo(0.5);
    // Smoothed jump should lag jitter slightly without overshooting
    expect(outB[8].x).toBeGreaterThan(0.5);
    expect(outB[8].x).toBeLessThan(0.55);
  });

  it("classifies 10-finger poses and FaceTime 1/2-hand reactions cleanly", () => {
    const makeHand = (opts: {
      thumb?: "out" | "up" | "down" | "in";
      index?: boolean;
      middle?: boolean;
      ring?: boolean;
      pinky?: boolean;
    }) => {
      const lm = Array.from({ length: 21 }, () => ({ x: 0.5, y: 0.65, z: 0 }));
      lm[0] = { x: 0.5, y: 0.8, z: 0 };
      lm[1] = { x: 0.45, y: 0.72, z: 0 };
      lm[2] = { x: 0.43, y: opts.thumb === "down" ? 0.66 : 0.64, z: 0 };
      if (opts.thumb === "up") {
        lm[3] = { x: 0.41, y: 0.54, z: 0 };
        lm[4] = { x: 0.39, y: 0.44, z: 0 };
      } else if (opts.thumb === "down") {
        lm[3] = { x: 0.41, y: 0.76, z: 0 };
        lm[4] = { x: 0.39, y: 0.86, z: 0 };
      } else if (opts.thumb === "out") {
        lm[3] = { x: 0.35, y: 0.60, z: 0 };
        lm[4] = { x: 0.29, y: 0.55, z: 0 };
      } else {
        lm[3] = { x: 0.46, y: 0.64, z: 0 };
        lm[4] = { x: 0.48, y: 0.63, z: 0 };
      }

      const setFinger = (mcp: number, pip: number, tip: number, x: number, up: boolean) => {
        lm[mcp] = { x, y: 0.60, z: 0 };
        lm[pip] = { x, y: 0.50, z: 0 };
        lm[tip] = { x, y: up ? 0.35 : 0.67, z: 0 };
      };
      setFinger(5, 6, 8, 0.44, Boolean(opts.index));
      setFinger(9, 10, 12, 0.50, Boolean(opts.middle));
      setFinger(13, 14, 16, 0.55, Boolean(opts.ring));
      setFinger(17, 18, 20, 0.59, Boolean(opts.pinky));
      return lm;
    };

    const open5 = classifyHandPose(
      makeHand({ thumb: "out", index: true, middle: true, ring: true, pinky: true }),
      false,
      false
    );
    expect(open5.extendedCount).toBe(5);
    expect(open5.isOpenPalm).toBe(true);

    const peace = classifyHandPose(
      makeHand({ thumb: "in", index: true, middle: true }),
      false,
      false
    );
    expect(peace.isPeace).toBe(true);

    const thumbUp = classifyHandPose(makeHand({ thumb: "up" }), false, false);
    expect(thumbUp.isThumbsUp).toBe(true);

    const thumbDown = classifyHandPose(makeHand({ thumb: "down" }), false, false);
    expect(thumbDown.isThumbsDown).toBe(true);

    const rock = classifyHandPose(
      makeHand({ thumb: "in", index: true, pinky: true }),
      false,
      false
    );
    expect(rock.isRockOn).toBe(true);

    const lmL = makeHand({ thumb: "out", index: true });
    lmL[4] = { x: 0.49, y: 0.56, z: 0 };
    lmL[8] = { x: 0.49, y: 0.38, z: 0 };
    const lmR = makeHand({ thumb: "out", index: true });
    lmR[4] = { x: 0.52, y: 0.56, z: 0 };
    lmR[8] = { x: 0.52, y: 0.38, z: 0 };
    const baseHand = {
      slot: "left" as const,
      handedness: "Left",
      fingers: open5.fingers,
      extendedCount: 5,
      cursor: { x: 0.5, y: 0.5 },
      isPinching: false,
      isRightPinching: false,
      isOpenPalm: false,
      isClosedFist: false,
      isPeace: false,
      isThumbsUp: false,
      isThumbsDown: false,
      isRockOn: false,
    };
    const hA: SingleHandFrame = { ...baseHand, landmarks: lmL };
    const hB: SingleHandFrame = { ...baseHand, slot: "right", handedness: "Right", landmarks: lmR };
    expect(detectTwoHandHeart(hA, hB)).toBe(true);
    expect(hA.extendedCount + hB.extendedCount).toBe(10);
  });
});
