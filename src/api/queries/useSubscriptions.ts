import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getStore, setStore } from "../storage";
import { KEYS } from "./keys";
import { useAuth } from "../../context/AuthContext";
import { useUI } from "../../context/UIContext";
import type { UserSubscription, PaymentTransaction, SubscriptionPlan, PastShift, SubscriptionRequest } from "../../context/types";
import { SUBSCRIPTION_PLANS } from "../../context/types";
import { processPayment, type PaymentGateway, type PaymentRequest } from "../../services/payment.service";
import { getSafeUUID } from "../../lib/uuid";

const defaultSubscription: UserSubscription = {
  planId: "free",
  status: "active",
  startDate: new Date().toISOString(),
  endDate: new Date(Date.now() + 86400000 * 365).toISOString(),
};

export function useUserSubscription() {
  return useQuery({
    queryKey: [KEYS.userSubscription],
    queryFn: () => getStore<UserSubscription>(KEYS.userSubscription, defaultSubscription),
  });
}

export function usePaymentTransactions() {
  return useQuery({
    queryKey: [KEYS.paymentTransactions],
    queryFn: () => getStore<PaymentTransaction[]>(KEYS.paymentTransactions, []),
  });
}

export function useSubscriptionPlans() {
  return useQuery({
    queryKey: [KEYS.subscriptionPlans],
    queryFn: () => getStore<SubscriptionPlan[]>(KEYS.subscriptionPlans, SUBSCRIPTION_PLANS),
  });
}

export function useUpdateSubscription() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (subscription: UserSubscription) =>
      setStore(KEYS.userSubscription, subscription).then(() => subscription),
    onSuccess: () => qc.invalidateQueries({ queryKey: [KEYS.userSubscription] }),
  });
}

export function usePurchasePlan() {
  const qc = useQueryClient();
  const { currentUserId } = useAuth();
  return useMutation({
    mutationFn: async ({
      plan,
      gateway,
      phone,
      email,
    }: {
      plan: SubscriptionPlan;
      gateway: PaymentGateway;
      phone: string;
      email: string;
    }) => {
      const paymentReq: PaymentRequest = {
        amount: plan.price,
        currency: plan.currency,
        userId: currentUserId || "unknown",
        planId: plan.id,
        description: plan.nameAr,
        customerPhone: phone,
        customerEmail: email,
      };

      const paymentRes = await processPayment(paymentReq, gateway);

      const tx: PaymentTransaction = {
        id: getSafeUUID(),
        userId: currentUserId || "unknown",
        planId: plan.id,
        amount: plan.price,
        currency: plan.currency,
        method: gateway,
        status: paymentRes.success ? "completed" : "failed",
        gateway: gateway,
        gatewayReference: paymentRes.gatewayReference,
        timestamp: new Date().toISOString(),
      };

      const existingTxs = await getStore<PaymentTransaction[]>(KEYS.paymentTransactions, []);
      await setStore(KEYS.paymentTransactions, [tx, ...existingTxs]);

      if (paymentRes.success) {
        const now = new Date();
        const endDate = new Date(now.getFullYear(), now.getMonth() + 1, now.getDate());
        const subscription: UserSubscription = {
          planId: plan.id,
          status: "active",
          startDate: now.toISOString(),
          endDate: endDate.toISOString(),
          paymentMethod: gateway,
          lastPaymentDate: now.toISOString(),
        };
        await setStore(KEYS.userSubscription, subscription);
      }

      return { payment: paymentRes, transaction: tx };
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [KEYS.userSubscription] });
      qc.invalidateQueries({ queryKey: [KEYS.paymentTransactions] });
    },
  });
}

export function useSubscriptionRequests() {
  return useQuery({
    queryKey: [KEYS.subscriptionRequests],
    queryFn: () => getStore<SubscriptionRequest[]>(KEYS.subscriptionRequests, []),
  });
}

// P0: Compress base64 data URLs to prevent oversized DB columns
async function compressDataUrl(dataUrl: string, maxWidth = 800, quality = 0.5): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      let w = img.width, h = img.height;
      if (w > maxWidth) { h = h * maxWidth / w; w = maxWidth; }
      const canvas = document.createElement("canvas");
      canvas.width = w; canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) { resolve(dataUrl); return; }
      ctx.drawImage(img, 0, 0, w, h);
      resolve(canvas.toDataURL("image/jpeg", quality));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

export function useAddSubscriptionRequest() {
  const qc = useQueryClient();
  const { currentUserId } = useAuth();
  return useMutation({
    mutationFn: async ({
      plan,
      walletNumber,
      screenshotDataUrl,
    }: {
      plan: SubscriptionPlan;
      walletNumber: string;
      screenshotDataUrl?: string;
    }) => {
      const existing = await getStore<SubscriptionRequest[]>(KEYS.subscriptionRequests, []);
      const compressed = screenshotDataUrl ? await compressDataUrl(screenshotDataUrl) : undefined;
      const req: SubscriptionRequest = {
        id: getSafeUUID(),
        userId: currentUserId || "unknown",
        userFullName: "",
        userPhone: "",
        walletNumber,
        screenshotDataUrl: compressed,
        planId: plan.id,
        planName: plan.nameAr,
        amount: plan.price,
        currency: plan.currency,
        status: "pending",
        createdAt: new Date().toISOString(),
      };
      const next = [req, ...existing];
      await setStore(KEYS.subscriptionRequests, next);

      const sub: UserSubscription = {
        planId: plan.id,
        status: "pending",
        startDate: new Date().toISOString(),
        endDate: new Date(Date.now() + 86400000 * 365).toISOString(),
        paymentMethod: "manual_transfer",
        lastPaymentDate: new Date().toISOString(),
      };
      await setStore(KEYS.userSubscription, sub);

      return req;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [KEYS.subscriptionRequests] });
      qc.invalidateQueries({ queryKey: [KEYS.userSubscription] });
    },
  });
}

export function useApproveSubscriptionRequest() {
  const qc = useQueryClient();
  const { currentUserId } = useAuth();
  return useMutation({
    mutationFn: async (req: SubscriptionRequest) => {
      const now = new Date();
      const endDate = new Date(now.getFullYear(), now.getMonth() + 1, now.getDate());

      const existingReqs = await getStore<SubscriptionRequest[]>(KEYS.subscriptionRequests, []);
      const updatedReqs = existingReqs.map((r) =>
        r.id === req.id
          ? { ...r, status: "approved" as const, reviewedAt: now.toISOString(), reviewedBy: currentUserId }
          : r
      );
      await setStore(KEYS.subscriptionRequests, updatedReqs);

      const subscription: UserSubscription = {
        planId: req.planId,
        status: "active",
        startDate: now.toISOString(),
        endDate: endDate.toISOString(),
        paymentMethod: "manual_transfer",
        lastPaymentDate: now.toISOString(),
      };
      await setStore(KEYS.userSubscription, subscription);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [KEYS.subscriptionRequests] });
      qc.invalidateQueries({ queryKey: [KEYS.userSubscription] });
    },
  });
}

export function useRejectSubscriptionRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (req: SubscriptionRequest) => {
      const existingReqs = await getStore<SubscriptionRequest[]>(KEYS.subscriptionRequests, []);
      const updatedReqs = existingReqs.map((r) =>
        r.id === req.id
          ? { ...r, status: "rejected" as const, reviewedAt: new Date().toISOString() }
          : r
      );
      await setStore(KEYS.subscriptionRequests, updatedReqs);

      const sub: UserSubscription = {
        planId: "free",
        status: "active",
        startDate: new Date().toISOString(),
        endDate: new Date(Date.now() + 86400000 * 365).toISOString(),
      };
      await setStore(KEYS.userSubscription, sub);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [KEYS.subscriptionRequests] });
      qc.invalidateQueries({ queryKey: [KEYS.userSubscription] });
    },
  });
}

export function useIsPremium(): boolean {
  const { data: subscription } = useUserSubscription();
  if (!subscription) return false;
  if (subscription.planId === "free") return false;
  if (subscription.status === "pending") return false;
  if (subscription.status !== "active") return false;
  const now = new Date();
  const end = new Date(subscription.endDate);
  return end > now;
}

export function useRemainingShiftsToday(): number {
  const { data: subscription } = useUserSubscription();
  const { data: shifts = [] } = useQuery({
    queryKey: [KEYS.shifts],
    queryFn: () => getStore<PastShift[]>(KEYS.shifts, []),
  });
  if (!subscription) return 0;
  const plan = SUBSCRIPTION_PLANS.find((p) => p.id === subscription.planId) || SUBSCRIPTION_PLANS[0];

  if (plan.maxShiftsPerMonth) {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
    const monthShifts = shifts.filter((s) => {
      const sd = s.date ? new Date(s.date).toISOString() : "";
      return sd >= monthStart;
    }).length;
    return Math.max(0, plan.maxShiftsPerMonth - monthShifts);
  }

  if (plan.maxShiftsPerDay === null) return Infinity;
  const today = new Date().toISOString().split("T")[0];
  const todayShifts = shifts.filter((s) => {
    const sd = s.date ? new Date(s.date).toISOString().split("T")[0] : "";
    return sd === today;
  }).length;
  return Math.max(0, plan.maxShiftsPerDay - todayShifts);
}
