import { useQuery } from '@tanstack/react-query';
import { Redirect, type Href } from 'expo-router';

import { getCurrentPregnancyApi } from '@/api/pregnancies/pregnancy.api';
import Loading from '@/components/common/Loading';
import { shouldRetry } from '@/lib/query';

/**
 * 앱의 시작 주소("/"). 별도 화면 없이 임신 정보 홈으로 보냅니다.
 * 내 임신 정보가 있으면 그 홈으로, 없으면 임신 정보가 없는 홈(연결된 산모가 있으면 그 산모의 홈)으로 갑니다.
 */
export default function HomeScreen() {
    const current = useQuery({
        queryKey: ['current-pregnancy'],
        queryFn: async () => (await getCurrentPregnancyApi()).data,
        // 로그인 직후나 임신 등록 후에도 최신 상태로 판단합니다.
        refetchOnMount: 'always',
        retry: shouldRetry,
    });

    if (current.isPending) return <Loading />;
    const id = current.data?.id;
    return <Redirect href={(id === undefined ? '/pregnancies' : `/pregnancies/${id}`) as Href} />;
}
