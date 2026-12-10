import type { Href } from 'expo-router';

// 베이비샵 화면 주소 모음 (typedRoutes 가 아직 새 화면을 모르므로 Href 로 맞춰 둡니다)
export const SHOP_ROUTE = {
    home: '/shop' as Href,
    category: '/shop/category' as Href,
    cart: '/shop/cart' as Href,
    like: '/shop/like' as Href,
    coupon: '/shop/coupon' as Href,
    customer: '/shop/customer' as Href,
    orderHistory: '/shop/order-history' as Href,
    order: (cartItemIds: number[]) => `/shop/order?cartItemIds=${cartItemIds.join(',')}` as Href,
    payment: '/shop/payment' as Href,
    orderDetail: (orderId: number) => `/shop/order/${orderId}` as Href,
    product: (productId: number) => `/shop/product/${productId}` as Href,
    reviewWrite: (params: { orderItemId: number; name: string; option: string; imageUrl: string | null }) =>
        `/shop/review/write?${new URLSearchParams({ ...params, orderItemId: String(params.orderItemId), imageUrl: params.imageUrl ?? '' })}` as Href,
    // 상품 목록으로: 분류나 검색어를 정해서 홈의 목록 영역으로 보냅니다.
    homeList: (params: { category?: string; keyword?: string }) => ({ pathname: '/shop', params }) as Href,
};
