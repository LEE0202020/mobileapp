import { useQuery } from '@tanstack/react-query';

import { getMyDashboardApi } from '@/api/user/user.api';
import { shouldRetry } from '@/lib/query';

/**
 * 지금 보는 임신이 보호자로 연결된 산모의 것인지(guardian), 종료된 내 임신인지(ended) 확인합니다.
 * 두 경우 모두 조회만 할 수 있고, 쓰기는 서버도 막습니다.
 */
export function useGuardianView(pregnancyId: string | undefined) {
    const dashboard = useQuery({
        queryKey: ['my-dashboard'],
        queryFn: ({ signal }) => getMyDashboardApi(signal),
        enabled: pregnancyId !== undefined,
        retry: shouldRetry,
    });
    const guardian = dashboard.data?.linked.some((item) => String(item.pregnancy.id) === pregnancyId) ?? false;
    const ended =
        dashboard.data?.pregnancies.some((item) => String(item.id) === pregnancyId && !item.active) ?? false;

    // 확인이 끝나기 전에는 쓰기 버튼을 보여 주지 않습니다.
    return { guardian, ended, canWrite: !dashboard.isPending && !guardian && !ended };
}
