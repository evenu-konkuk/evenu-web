const STEPS = [
  {
    no: '01',
    title: '출발지만 입력',
    desc: '링크로 들어와 닉네임과 출발지만 알려주세요. 가입은 필요 없어요.',
    tone: 'bg-accent-100 text-accent-800',
  },
  {
    no: '02',
    title: '공평한 Top 3',
    desc: '이동 시간·환승·도보를 함께 계산해 모두에게 고른 후보를 골라요.',
    tone: 'bg-primary-100 text-primary-700',
  },
  {
    no: '03',
    title: '경로와 주변까지',
    desc: '사람별 경로와 그 동네 맛집·카페·놀거리를 한 화면에서 확인해요.',
    tone: 'bg-secondary-200 text-secondary-900',
  },
]

export default function HowItWorksSection() {
  return (
    <section className="mt-7">
      <div className="flex items-baseline justify-between">
        <h2 className="font-heading text-[18px] font-extrabold tracking-tight text-foreground-950">
          3단계면 끝나요
        </h2>
        <span className="text-[11px] text-foreground-400">초대 참여는 로그인 없이</span>
      </div>

      <ol className="mt-3 divide-y divide-background-200 border-y border-background-200">
        {STEPS.map((step) => (
          <li key={step.no} className="flex gap-3 py-3.5">
            <span
              className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-heading text-[11px] font-bold ${step.tone}`}
            >
              {step.no}
            </span>
            <div>
              <p className="text-[15px] font-bold tracking-tight text-foreground-950">{step.title}</p>
              <p className="mt-1 text-[13px] leading-relaxed text-foreground-500">{step.desc}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}
