import ProductImage from "@/components/common/shop/ProductImage";
import { ProductDetailDTO } from "@/types/shop/product.type";
import { Feather } from "@expo/vector-icons";
import { Text, View } from "react-native";

const FEATURE_ICONS = ["heart", "feather", "refresh-cw"] as const;

// 상품 상세의 소개 구역: 큰 사진 + 특징 → 디테일(노란 배경) → 색상별 사진
export default function ProductStory({ product }: { product: ProductDetailDTO }) {
    const photos = product.images.length > 0 ? product.images : product.imageUrl ? [product.imageUrl] : [];
    // 사진이 모자라면 첫 사진을 다시 씁니다.
    const photo = (index: number) => photos[index] ?? photos[0];

    return (
        <>
            <View className="mt-[64px] px-[16px]">
                <Text className="mb-[10px] text-[10px] font-pretendard-bold tracking-wide text-brand">NESTEP&apos;S SOFT PICK</Text>
                <Text accessibilityRole="header" className="text-[20px] font-pretendard-bold leading-[34px] text-ink">{"오늘의 쉼이,\n조금 더 포근해지도록."}</Text>
                {!!product.description && <Text className="mt-[16px] font-pretendard text-[13px] leading-[21px] text-muted">{product.description}</Text>}
                <ProductImage uri={photo(0)} alt={product.name} className="mt-[28px] rounded-[14px]" />
                <View className="mt-[24px] gap-[16px]">
                    {product.features.map((feature, index) => (
                        <View key={feature.title} className="rounded-[20px] border border-outline px-[16px] py-[24px]">
                            <View className="flex-row items-center justify-between">
                                <Text className="font-pretendard text-[11px] text-brand">{String(index + 1).padStart(2, "0")}</Text>
                                <Feather name={FEATURE_ICONS[index % FEATURE_ICONS.length]} size={18} color="#13CDA6" />
                            </View>
                            <Text className="mt-[10px] text-[15px] font-pretendard-bold text-ink">{feature.title}</Text>
                            <Text className="mt-[10px] font-pretendard text-[12px] leading-[19px] text-muted">{feature.description}</Text>
                        </View>
                    ))}
                </View>
            </View>

            {photos.length > 0 && (
                <View className="mx-[10px] mt-[48px] rounded-[14px] bg-[#FFF3B0] px-[16px] py-[32px]">
                    <Text className="text-[10px] font-pretendard-bold tracking-wide text-brand-deep">THE SMALL DETAILS</Text>
                    <Text accessibilityRole="header" className="mt-[10px] text-[20px] font-pretendard-bold leading-[31px] text-ink">{"가까이에서 보는\n작은 디테일"}</Text>
                    <ProductImage uri={photo(2)} alt={`${product.name} 자세히 보기`} className="mt-[28px] rounded-[20px]" />
                </View>
            )}

            {product.options.length > 1 && (
                <View className="mt-[64px] px-[16px]">
                    <Text className="mb-[10px] text-[10px] font-pretendard-bold tracking-wide text-brand">COLOR PALETTE</Text>
                    <Text accessibilityRole="header" className="text-[20px] font-pretendard-bold leading-[31px] text-ink">{`취향에 맞춰 고르는\n${product.options.length}가지 색상`}</Text>
                    <View className="mt-[28px] gap-[24px]">
                        {product.options.map((option, index) => (
                            <View key={option.id}>
                                <ProductImage uri={option.imageUrl ?? photo(index)} alt={option.name} className="rounded-[14px]" />
                                <View className="mt-[16px] flex-row items-center gap-[10px]">
                                    {!!option.colorCode && <View className="h-[16px] w-[16px] rounded-full" style={{ backgroundColor: option.colorCode }} />}
                                    <Text className="text-[13px] font-pretendard-bold text-ink">{option.name}</Text>
                                </View>
                            </View>
                        ))}
                    </View>
                </View>
            )}
        </>
    );
}
