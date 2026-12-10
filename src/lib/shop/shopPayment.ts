import { PAYMENT_METHOD_LABEL, PaymentMethodEnum } from "@/enums/shop/order.enum";

// 결제 수단별 선택 항목 (웹 주문서와 같은 목록). 카드번호·계좌번호 같은 민감 정보는 받지 않습니다.
export const CARDS = ["삼성", "신한", "KB국민", "NH농협", "롯데", "BC", "우리", "하나", "현대"];
export const INSTALLMENTS = ["일시불", "2개월", "3개월", "6개월"];
export const EASY_PAYS = ["토스페이", "네이버페이", "페이코", "카카오페이"];
export const BANKS = ["국민은행", "신한은행", "우리은행", "하나은행"];

export interface PaymentChoice {
    method: PaymentMethodEnum;
    card: string;
    installment: string;
    easyPay: string;
    bank: string;
}

export const DEFAULT_PAYMENT: PaymentChoice = { method: PaymentMethodEnum.CARD, card: "", installment: INSTALLMENTS[0], easyPay: "", bank: "" };

// 아직 고르지 않은 항목이 있으면 안내 문구를, 다 골랐으면 null 을 돌려줍니다.
export const getPaymentMissing = ({ method, card, easyPay, bank }: PaymentChoice) => {
    if (method === PaymentMethodEnum.CARD) return card ? null : "카드를 선택해 주세요.";
    if (method === PaymentMethodEnum.EASY_PAY) return easyPay ? null : "간편결제를 선택해 주세요.";
    return bank ? null : "은행을 선택해 주세요.";
};

// 결제창에 보여 줄 이름 (예: "계좌이체 · 국민은행")
export const getPaymentTitle = ({ method, card, installment, easyPay, bank }: PaymentChoice) => {
    const detail = method === PaymentMethodEnum.CARD ? `${card} · ${installment}` : method === PaymentMethodEnum.EASY_PAY ? easyPay : bank;
    return `${PAYMENT_METHOD_LABEL[method]} · ${detail}`;
};
