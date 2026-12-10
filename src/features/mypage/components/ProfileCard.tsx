import type { Profile } from '@/api/members'

interface ProfileCardProps {
  profile: Profile
  onEdit: () => void
}

export default function ProfileCard({ profile, onEdit }: ProfileCardProps) {
  const isKakao = profile.login_type === 'KAKAO'

  return (
    <div className="mt-1 flex items-center gap-3.5 rounded-2xl border border-accent-300 bg-accent-100 px-4 py-5">
      <span className="flex h-[62px] w-[62px] shrink-0 items-center justify-center rounded-full bg-secondary-200 font-heading text-[24px] font-bold text-secondary-950">
        {profile.nickname.slice(0, 1)}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-heading text-[21px] font-extrabold tracking-tight text-foreground-950">
          {profile.nickname}
        </p>
        <p className="mt-1 truncate text-[12px] text-foreground-500">{profile.email}</p>
        <span className="mt-2 inline-flex items-center gap-1 rounded-full border border-background-300 bg-background-50 px-2 py-1 text-[10.5px] font-medium text-foreground-700">
          <i className={`${isKakao ? 'ri-kakao-talk-fill' : 'ri-mail-line'} text-[11px] text-foreground-900`} />
          {isKakao ? '카카오 로그인' : '이메일 로그인'}
        </span>
      </div>
      <button
        type="button"
        onClick={onEdit}
        className="shrink-0 cursor-pointer whitespace-nowrap rounded-lg border border-background-300 bg-background-50 px-3 py-2 text-[11.5px] font-semibold text-foreground-800 hover:bg-background-100"
      >
        내 정보 수정
      </button>
    </div>
  )
}
