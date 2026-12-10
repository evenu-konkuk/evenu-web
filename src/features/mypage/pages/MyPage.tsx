import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { logout } from '@/api/auth'
import { ApiError } from '@/api/client'
import { getMyProfile, type Profile } from '@/api/members'
import { getMyOrigins, type MemberOrigin } from '@/api/origins'
import PageHeader from '@/components/PageHeader'
import AccountMenu from '../components/AccountMenu'
import MyMeetingsSection from '../components/MyMeetingsSection'
import OriginSection from '../components/OriginSection'
import ProfileCard from '../components/ProfileCard'
import ProfileEditSheet from '../components/ProfileEditSheet'
import WithdrawSheet from '../components/WithdrawSheet'

type Sheet = 'edit' | 'withdraw' | null

export default function MyPage() {
  const navigate = useNavigate()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [origins, setOrigins] = useState<MemberOrigin[]>([])
  const [loadError, setLoadError] = useState(false)
  const [sheet, setSheet] = useState<Sheet>(null)
  const [toast, setToast] = useState('')
  const toastTimer = useRef<number | undefined>(undefined)

  const showToast = useCallback((message: string) => {
    setToast(message)
    window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(''), 2000)
  }, [])

  useEffect(() => () => window.clearTimeout(toastTimer.current), [])

  const goToLogin = useCallback(
    () => navigate('/login', { replace: true, state: { redirectTo: '/mypage' } }),
    [navigate],
  )

  const loadOrigins = useCallback(
    () =>
      getMyOrigins()
        .then((res) => setOrigins(res.origins))
        .catch(() => setOrigins([])),
    [],
  )

  useEffect(() => {
    getMyProfile()
      .then((res) => {
        setProfile(res)
        return loadOrigins()
      })
      .catch((error) => {
        if (error instanceof ApiError && error.status === 401) goToLogin()
        else setLoadError(true)
      })
  }, [goToLogin, loadOrigins])

  const handleOriginChanged = (message: string) => {
    showToast(message)
    void loadOrigins()
  }

  const handleLogout = async () => {
    try {
      await logout()
    } finally {
      navigate('/home', { replace: true })
    }
  }

  return (
    <>
      <PageHeader title="마이페이지" backTo="/home" />

      <div className="flex-1 px-5 pb-8">
        {toast && (
          <div
            role="status"
            className="mb-3 rounded-xl bg-foreground-950 px-4 py-3 text-[11.5px] font-medium text-background-50"
          >
            {toast}
          </div>
        )}

        {loadError && (
          <p className="mt-10 text-center text-[13px] text-foreground-500">
            내 정보를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.
          </p>
        )}

        {profile && (
          <>
            <ProfileCard profile={profile} onEdit={() => setSheet('edit')} />
            <OriginSection origins={origins} onChanged={handleOriginChanged} />
            <MyMeetingsSection />
            <AccountMenu
              items={[
                {
                  id: 'terms',
                  label: '서비스 이용약관',
                  icon: 'ri-file-text-line',
                  onClick: () => showToast('이용약관은 준비 중이에요.'),
                },
                {
                  id: 'privacy',
                  label: '개인정보 처리방침',
                  icon: 'ri-shield-check-line',
                  onClick: () => showToast('개인정보 처리방침은 준비 중이에요.'),
                },
                { id: 'logout', label: '로그아웃', icon: 'ri-logout-box-r-line', onClick: handleLogout },
                {
                  id: 'withdraw',
                  label: '회원 탈퇴',
                  icon: 'ri-user-unfollow-line',
                  danger: true,
                  onClick: () => setSheet('withdraw'),
                },
              ]}
            />
            <p className="mt-6 text-center text-[11.5px] text-foreground-300">evenu · v1.0</p>
          </>
        )}
      </div>

      {profile && sheet === 'edit' && (
        <ProfileEditSheet
          profile={profile}
          onClose={() => setSheet(null)}
          onNicknameChanged={(nickname) => {
            setProfile({ ...profile, nickname })
            setSheet(null)
            showToast('닉네임을 변경했어요.')
          }}
          onPasswordChanged={() =>
            navigate('/login', { replace: true, state: { redirectTo: '/mypage' } })
          }
        />
      )}
      {profile && sheet === 'withdraw' && (
        <WithdrawSheet
          profile={profile}
          onClose={() => setSheet(null)}
          onWithdrawn={() => navigate('/home', { replace: true })}
        />
      )}
    </>
  )
}
