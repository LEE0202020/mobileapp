import type { CreateOrderDTO } from '@/types/shop/order.type';
import { create } from 'zustand';

// 주문서에서 결제 페이지로 넘기는 값
export interface PendingPayment {
    order: CreateOrderDTO;
    methodLabel: string;
    isDeposit: boolean;
    itemName: string;
    amount: number;
}

interface ShopPaymentState {
    pending: PendingPayment | null;
    setPending: (pending: PendingPayment | null) => void;
}

export const useShopPaymentStore = create<ShopPaymentState>((set) => ({
    pending: null,
    setPending: (pending) => set({ pending }),
}));
