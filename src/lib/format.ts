const pad = (value: number) => String(value).padStart(2, '0');

/** 1071 → "1,071" */
export function formatCount(value: number): string {
    return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/** 01012345678 → 010-1234-5678 (입력 중에도 사용합니다) */
export function formatPhone(value: string): string {
    const digits = value.replace(/\D/g, '').slice(0, 11);
    if (digits.length < 4) return digits;
    if (digits.length < 8) return `${digits.slice(0, 3)}-${digits.slice(3)}`;
    return digits.length === 11
        ? `${digits.slice(0, 3)}-${digits.slice(3, 7)}-${digits.slice(7)}`
        : `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
}

/** "방금 전", "5분 전", "3시간 전", "7일 전". 7일이 지나면 "26년 11월 30일" */
export function formatRelativeTime(createdAt: string, now: Date = new Date()): string {
    const date = new Date(createdAt);
    const minutes = Math.floor((now.getTime() - date.getTime()) / 60_000);
    if (minutes < 1) return '방금 전';
    if (minutes < 60) return `${minutes}분 전`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}시간 전`;
    const days = Math.floor(hours / 24);
    if (days <= 7) return `${days}일 전`;
    return `${pad(date.getFullYear() % 100)}년 ${pad(date.getMonth() + 1)}월 ${pad(date.getDate())}일`;
}
