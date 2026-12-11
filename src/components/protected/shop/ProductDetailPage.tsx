import ErrorComponent from "@/components/common/ErrorComponent";
import Loading from "@/components/common/Loading";
import Button from "@/components/common/shop/Button";
import LikeButton from "@/components/common/shop/LikeButton";
import ProductImage from "@/components/common/shop/ProductImage";
import QuantityStepper from "@/components/common/shop/QuantityStepper";
import ShopHeader from "@/components/common/shop/ShopHeader";
import ShopLayout from "@/components/common/shop/ShopLayout";
import StarRating from "@/components/common/shop/StarRating";
import { getCategoryLabel } from "@/enums/shop/category.enum";
import { ButtonSizeEnum, ButtonVariantEnum } from "@/enums/shop/common.enum";
import { useAddCart } from "@/hooks/shop-cart/useCart";
import { useProduct } from "@/hooks/shop-cart/useProducts";
import { FREE_SHIPPING_PRICE, SHIPPING_FEE } from "@/lib/price";
import { formatWon } from "@/lib/shop/shopFormat";
import { SHOP_ROUTE } from "@/lib/shop/shopRoutes";
import { cn } from "@/lib/utils";
import { ProductDetailDTO } from "@/types/shop/product.type";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Alert, Pressable, ScrollView, Share, Text, View } from "react-native";
import ProductDetailImages from "./ProductDetailImages";
import ProductInquiries from "./ProductInquiries";
import ProductStory from "./ProductStory";
import ProductReviews from "./ProductReviews";

const NO_OPTION = "기본"; // 옵션이 없는 상품의 이름

// 구역 제목 (영문 작은 글자 + 큰 제목)
function Heading({ eyebrow, title }: { eyebrow?: string; title: string }) {
    return (
        <View>
            {!!eyebrow && <Text className="mb-[10px] text-[10px] font-pretendard-bold tracking-wide text-brand">{eyebrow}</Text>}
            <Text accessibilityRole="header" className="text-[20px] font-pretendard-bold leading-[31px] text-ink">{title}</Text>
        </View>
    );
}

// 상품 상세 본문 (상품 데이터가 준비된 뒤에 그립니다)
function ProductDetailBody({ product }: { product: ProductDetailDTO }) {
    const gallery = product.images.length > 0 ? product.images : [product.imageUrl ?? ""];
    const [imageIndex, setImageIndex] = useState(0);
    const [optionName, setOptionName] = useState(product.options[0]?.name ?? NO_OPTION);
    const [quantity, setQuantity] = useState(1);
    const addCart = useAddCart();
    const total = product.price * quantity;

    const shareProduct = () => void Share.share({ message: `${product.name} ${formatWon(product.price)}` });
    // 장바구니에 담습니다. goCart 면 바로 장바구니로 이동합니다.
    const addToCart = (goCart: boolean) => {
        addCart.mutate({ productId: product.id, quantity, option: optionName === NO_OPTION ? "" : optionName }, {
            onSuccess: () => {
                if (goCart) return router.push(SHOP_ROUTE.cart);
                Alert.alert("장바구니", "장바구니에 담았어요.", [{ text: "계속 쇼핑", style: "cancel" }, { text: "장바구니 보기", onPress: () => router.push(SHOP_ROUTE.cart) }]);
            },
            onError: (error) => Alert.alert("담지 못했어요", error.message),
        });
    };

    return (
        <>
            <ScrollView contentContainerClassName="pb-[112px]">
                {/* 사진: 큰 사진 + 작은 사진 */}
                <View className="px-[16px] pt-[20px]">
                    <ProductImage uri={gallery[imageIndex]} alt={product.name} className="rounded-[14px]">
                        <View className="absolute left-[16px] top-[16px] h-[28px] justify-center rounded-full bg-brand px-[14px]"><Text className="text-[11px] font-pretendard-bold text-white">NESTEP PICK</Text></View>
                    </ProductImage>
                    {gallery.length > 1 && (
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mt-[10px]" contentContainerClassName="gap-[10px]">
                            {gallery.map((uri, index) => (
                                <Pressable key={uri} accessibilityRole="button" accessibilityLabel={`사진 ${index + 1}`} accessibilityState={{ selected: index === imageIndex }} onPress={() => setImageIndex(index)} className={cn("w-[64px] rounded-[16px] border-2", index === imageIndex ? "border-brand" : "border-transparent")}>
                                    <ProductImage uri={uri} className="rounded-[12px]" />
                                </Pressable>
                            ))}
                        </ScrollView>
                    )}
                </View>

                {/* 이름·가격 */}
                <View className="px-[16px] pt-[24px]">
                    <View className="flex-row items-center justify-between">
                        <Text className="text-[11px] font-pretendard-bold text-brand">{product.seller} / {getCategoryLabel(product.category)}</Text>
                        <Pressable accessibilityRole="button" accessibilityLabel="공유하기" hitSlop={8} onPress={shareProduct}><Ionicons name="share-outline" size={20} color="#13CDA6" /></Pressable>
                    </View>
                    <Text accessibilityRole="header" className="mt-[16px] text-[20px] font-pretendard-bold leading-[34px] text-ink">{product.name}</Text>
                    {!!product.description && <Text className="font-pretendard mt-[10px] text-[13px] text-muted">{product.description}</Text>}
                    <View className="mt-[20px] flex-row items-center gap-[10px]">
                        <StarRating rating={product.rating} size={15} />
                        <Text className="text-[13px] font-pretendard-bold text-ink">{product.rating.toFixed(1)}</Text>
                        <Text className="font-pretendard text-[12px] text-muted">리뷰 {product.reviewCount}개</Text>
                    </View>
                    {product.originalPrice !== null && product.originalPrice > product.price && <Text className="font-pretendard mt-[24px] text-[13px] text-muted line-through">{formatWon(product.originalPrice)}</Text>}
                    <View className="flex-row items-baseline gap-[10px]">
                        {product.discountRate > 0 && <Text className="text-[20px] font-pretendard-extrabold text-brand">{product.discountRate}%</Text>}
                        <Text className="text-[20px] font-pretendard-extrabold text-ink">{formatWon(product.price)}</Text>
                    </View>

                    <View className="mt-[28px] gap-[14px]">
                        <View className="flex-row gap-[20px]"><Text className="font-pretendard w-[36px] text-[12px] text-muted">배송</Text><Text className="font-pretendard flex-1 text-[13px] text-ink">{product.isFreeShipping ? "무료배송 · 제주/도서산간 별도" : `${formatWon(SHIPPING_FEE)} (${formatWon(FREE_SHIPPING_PRICE)} 이상 구매 시 무료)`}</Text></View>
                        {product.point > 0 && <View className="flex-row gap-[20px]"><Text className="font-pretendard w-[36px] text-[12px] text-muted">혜택</Text><Text className="font-pretendard flex-1 text-[13px] text-ink">최대 {product.point.toLocaleString("ko-KR")}P 적립</Text></View>}
                    </View>
                </View>

                {/* 옵션·수량 */}
                <View className="mx-[16px] mt-[28px] border-t border-line-strong pt-[24px]">
                    <Text className="text-[15px] font-pretendard-bold text-ink">{product.options.length > 0 ? "색상 선택" : "수량 선택"}</Text>
                    {product.options.length > 0 && (
                        <View className="mt-[20px] flex-row flex-wrap gap-[10px]">
                            {product.options.map((option) => (
                                <Pressable key={option.id} accessibilityRole="radio" accessibilityState={{ checked: optionName === option.name }} onPress={() => setOptionName(option.name)} className={cn("h-[48px] flex-row items-center gap-[10px] rounded-full border-2 px-[16px]", optionName === option.name ? "border-brand" : "border-outline")}>
                                    {!!option.colorCode && <View className="h-[24px] w-[24px] rounded-full" style={{ backgroundColor: option.colorCode }} />}
                                    <Text className="text-[13px] font-pretendard-bold text-ink">{option.name}</Text>
                                    {optionName === option.name && <Ionicons name="checkmark" size={14} color="#13CDA6" />}
                                </Pressable>
                            ))}
                        </View>
                    )}
                    <View className="mt-[20px] flex-row items-center justify-between rounded-[16px] bg-[#F5F4EF] px-[16px] py-[20px]">
                        <View><Text className="text-[13px] font-pretendard-bold text-ink">{optionName}</Text><Text className="font-pretendard mt-[6px] text-[11px] text-muted">수량</Text></View>
                        <QuantityStepper value={quantity} onChange={setQuantity} />
                    </View>
                    <View className="mt-[24px] flex-row items-center justify-between">
                        <Text className="font-pretendard text-[13px] text-muted">총 상품 금액</Text>
                        <Text className="text-[20px] font-pretendard-extrabold text-ink">{formatWon(total)}</Text>
                    </View>
                    <View className="mt-[24px] flex-row items-center gap-[16px]">
                        <LikeButton productId={product.id} isLiked={product.isLiked} size={22} className="h-[48px] w-[32px]" />
                        <Button variant={ButtonVariantEnum.OUTLINE} size={ButtonSizeEnum.LARGE} disabled={addCart.isPending} onPress={() => addToCart(false)} className="flex-1">장바구니</Button>
                        <Button size={ButtonSizeEnum.LARGE} disabled={addCart.isPending} onPress={() => addToCart(true)} className="flex-1">바로 구매하기</Button>
                    </View>
                </View>

                <View className="mx-[16px] mt-[24px] flex-row items-center gap-[16px] rounded-[20px] bg-brand px-[16px] py-[24px]">
                    <Ionicons name="heart-outline" size={26} color="#FFFFFF" />
                    <View className="flex-1">
                        <Text className="text-[14px] font-pretendard-bold text-white">엄마의 쉼도, 소중한 준비니까.</Text>
                        <Text className="mt-[6px] font-pretendard text-[11px] text-white/90">매일의 휴식에 포근함을 더해 보세요.</Text>
                    </View>
                </View>

                {/* 상품 소개: 사진과 특징, 디테일, 색상 */}
                <ProductStory product={product} />
                <ProductDetailImages images={product.detailImages} />

                {/* 상품 정보 표 */}
                {product.info.length > 0 && (
                    <View className="mt-[64px] px-[16px]">
                        <Heading title="상품 정보" />
                        <Text className="font-pretendard mt-[10px] text-[12px] text-muted">주문 전 구성과 관리 방법을 확인해 주세요.</Text>
                        <View className="mt-[24px] border-t-2 border-[#292E31]">
                            {product.info.map(({ label, value }) => (
                                <View key={label} className="flex-row border-b border-line-strong">
                                    <Text className="w-[92px] bg-[#F5F4EF] px-[16px] py-[20px] text-[12px] font-pretendard-bold text-ink">{label}</Text>
                                    <Text className="font-pretendard flex-1 px-[16px] py-[20px] text-[12px] leading-[19px] text-muted">{value}</Text>
                                </View>
                            ))}
                        </View>
                    </View>
                )}

                <View className="mt-[64px] px-[16px]"><ProductReviews productId={product.id} /></View>
                <View className="mt-[64px] px-[16px]"><ProductInquiries productId={product.id} /></View>

                {/* 배송·교환 안내 (정해진 안내 문구) */}
                <View className="mt-[64px] px-[16px]">
                    <Heading title="배송·교환 안내" />
                    <View className="mt-[24px] gap-[16px]">
                        <View className="rounded-[14px] bg-[#F5F4EF] px-[16px] py-[24px]">
                            <Text className="text-[14px] font-pretendard-bold text-brand-deep">배송 안내</Text>
                            <Text className="font-pretendard mt-[16px] text-[12px] leading-[21px] text-muted">{`${formatWon(FREE_SHIPPING_PRICE)} 이상 구매 시 무료배송\n주문 확인 후 영업일 기준 1~2일 출고\n제주·도서산간 지역은 추가 비용이 발생할 수 있어요.`}</Text>
                        </View>
                        <View className="rounded-[14px] bg-[#F5F4EF] px-[16px] py-[24px]">
                            <Text className="text-[14px] font-pretendard-bold text-brand-deep">교환·반품 안내</Text>
                            <Text className="font-pretendard mt-[16px] text-[12px] leading-[21px] text-muted">{"상품 수령 후 7일 이내 문의해 주세요.\n사용·세탁 전 상품 상태와 구성을 확인해 주세요.\n자세한 절차는 고객센터를 이용해 주세요."}</Text>
                        </View>
                    </View>
                </View>
            </ScrollView>

            {/* 아래에 고정된 구매 바 */}
            <View className="absolute inset-x-0 bottom-0 flex-row items-center gap-[16px] border-t border-line-strong bg-surface px-[16px] py-[12px]">
                <LikeButton productId={product.id} isLiked={product.isLiked} size={22} className="h-[48px] w-[48px] rounded-full border border-outline" />
                <Button size={ButtonSizeEnum.LARGE} disabled={addCart.isPending} onPress={() => addToCart(true)} className="flex-1">{`${formatWon(total)} · 구매하기`}</Button>
            </View>
        </>
    );
}

// 상품 상세
export default function ProductDetailPage() {
    const { productId } = useLocalSearchParams<{ productId: string }>();
    const { data: product, isLoading, isError, refetch } = useProduct(Number(productId));

    return (
        <ShopLayout>
            <ShopHeader showActions />
            <View className="flex-1">
                {isLoading && <Loading />}
                {isError && <ErrorComponent message="상품을 불러오지 못했어요." onRetry={() => void refetch()} />}
                {product && <ProductDetailBody key={product.id} product={product} />}
            </View>
        </ShopLayout>
    );
}
