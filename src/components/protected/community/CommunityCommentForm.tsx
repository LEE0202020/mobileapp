import { Feather } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import { useMyProfileImage } from '@/hooks/protected/community/useMyProfileImage';
import { cn } from '@/lib/utils';
import { colors } from '@/styles/tokens';

import IconButton from './IconButton';
import ProfileAvatar from './ProfileAvatar';

interface CommunityCommentFormProps {
    /** 등록에 실패하면 reject 해야 입력한 내용이 남습니다. */
    onSubmit: (body: string) => Promise<void>;
    onClose: () => void;
}

export default function CommunityCommentForm({ onSubmit, onClose }: CommunityCommentFormProps) {
    const [text, setText] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const myImageUrl = useMyProfileImage();
    const canSubmit = text.trim().length > 0 && !submitting;

    const submit = async () => {
        if (!canSubmit) return;
        setSubmitting(true);
        try {
            await onSubmit(text.trim());
        } catch {
            // 실패 안내는 요청한 쪽에서 보여줍니다.
            setSubmitting(false);
        }
    };

    return (
        <View className="min-h-[58px] flex-row items-center gap-[8px] border-t border-line px-[12px] py-[8px]">
            <IconButton label="댓글 입력 닫기" onPress={onClose}>
                <Feather name="x" size={18} color={colors.muted} />
            </IconButton>
            <ProfileAvatar uri={myImageUrl} size={32} />
            <TextInput
                autoFocus
                value={text}
                onChangeText={setText}
                onSubmitEditing={submit}
                returnKeyType="send"
                accessibilityLabel="댓글 내용"
                placeholder="따뜻한 응원을 남겨주세요"
                placeholderTextColor={colors.placeholder}
                className="h-[40px] min-w-0 flex-1 rounded-full bg-field px-[14px] py-0 font-pretendard text-[13px] text-ink outline-none"
            />
            <Pressable
                accessibilityRole="button"
                accessibilityState={{ disabled: !canSubmit }}
                disabled={!canSubmit}
                onPress={submit}
                className="px-[6px] py-[10px]"
            >
                <Text className={cn('font-pretendard-bold text-[14px]', canSubmit ? 'text-brand-deep' : 'text-disabled')}>
                    등록
                </Text>
            </Pressable>
        </View>
    );
}
