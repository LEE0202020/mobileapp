import { useQuery } from '@tanstack/react-query';

import { getMyDashboardApi } from '@/api/user/user.api';
import { shouldRetry } from '@/lib/query';

/** 로그인한 내 프로필 사진 주소. 사진이 없거나 아직 불러오지 못했으면 없습니다. */
export function useMyProfileImage() {
    const dashboard = useQuery({
        queryKey: ['my-dashboard'],
        queryFn: ({ signal }) => getMyDashboardApi(signal),
        retry: shouldRetry,
    });
    return dashboard.data?.user_profile_image_url;
}
