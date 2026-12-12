import { CategoryEnum } from "@/enums/shop/category.enum";
import { findLocalProduct, findLocalProducts } from "@/lib/shop/shopCatalog";
import { toShopImageSource } from "@/lib/shop/shopImage";
import { getLocalLikeIds } from "@/lib/shop/shopLocalLikes";
import { PageDTO } from "@/types/shop/page.type";
import { ProductDetailDTO, ProductDTO, ProductListDTO } from "@/types/shop/product.type";
import { apiFetch, toQuery } from "./client";
import { withLocalFallback } from "./fallback";

const SERVER_MAX_LIMIT = 50;

// 모바일에서 보이지 않게 할 상품 번호: 12 데일리 모이스처 바디로션, 14 마이 퍼스트 테디 베어, 15 소프트 거즈 손수건 2종
const HIDDEN_PRODUCT_IDS = [12, 14, 15];

// 앱의 assets/images/shop/products 에 사진이 담긴 상품인지 (서버 사진 주소를 앱 파일로 바꿀 수 있는지)
const isShown = ({ id, imageUrl }: ProductDTO) => !HIDDEN_PRODUCT_IDS.includes(id) && typeof toShopImageSource(imageUrl) === "number";

// 상품 목록 (분류·정렬·검색어·쪽 번호). 분류가 ALL 이면 서버에 보내지 않습니다.
// 앱에 사진이 담긴 상품만, 숨기기로 한 상품은 빼고 보여 줍니다. (서버가 준 정렬 순서는 그대로 지킵니다)
export const getProducts = (params: ProductListDTO = {}) => {
    const { category, sort, keyword, offset = 0, limit = 20 } = params;
    const query = { category: category === CategoryEnum.ALL ? undefined : category, sort, keyword };
    return withLocalFallback(
        (async () => {
            // 쪽마다 따로 거르면 개수·쪽이 어긋나므로, 한 번에 받아 거른 뒤 쪽을 나눕니다.
            const all = await apiFetch<PageDTO<ProductDTO>>(`/babyshop/products${toQuery({ ...query, offset: 0, limit: SERVER_MAX_LIMIT })}`);
            if (all.total_count > SERVER_MAX_LIMIT) return apiFetch<PageDTO<ProductDTO>>(`/babyshop/products${toQuery({ ...query, offset, limit })}`);
            const shown = (all.items ?? []).filter(isShown);
            return { ...all, total_count: shown.length, offset, limit, total_pages: Math.max(1, Math.ceil(shown.length / limit)), items: shown.slice(offset, offset + limit) };
        })(),
        async () => {
            const liked = await getLocalLikeIds();
            const page = findLocalProducts({ ...params, offset: 0, limit: SERVER_MAX_LIMIT });
            const shown = (page.items ?? []).filter(isShown);
            const { offset = 0, limit = 20 } = params;
            return { ...page, total_count: shown.length, offset, limit, total_pages: Math.max(1, Math.ceil(shown.length / limit)), items: shown.slice(offset, offset + limit).map((product) => ({ ...product, isLiked: liked.includes(product.id) })) };
        },
    );
};

// 상품 상세
export const getProduct = (productId: number) =>
    withLocalFallback(apiFetch<ProductDetailDTO>(`/babyshop/products/${productId}`), async () => {
        const product = findLocalProduct(productId);
        return product && { ...product, isLiked: (await getLocalLikeIds()).includes(productId) };
    });
