import type { ReactNode } from 'react'
import { Embers } from '../../components/common/Ornaments'
import { useDocumentMeta } from '../../hooks/useDocumentMeta'
import { SealRule } from '../../components/common/Phone'

export function StatusLayout({ code, title, body, actions }: { code?: string; title: string; body: ReactNode; actions?: ReactNode }) {
  useDocumentMeta(title)
  return (
    <section className="relative isolate flex min-h-[80vh] items-center overflow-hidden pt-24 pb-16">
      <div className="red-smoke -z-10 opacity-60" aria-hidden />
      <Embers density={20} className="-z-10" />
      <div className="container-x text-center">
        {code && <p className="stamp text-8xl max-md:text-6xl sm:text-9xl">{code}</p>}
        <h1 className="mt-4 text-3xl font-bold max-md:hidden sm:text-4xl">{title}</h1>
        <h1 className={'ph-title mt-4 md:hidden' + '' + (title.length > 16 ? ' is-longer' : ' is-long')}>{title}</h1>
        <SealRule className="mt-3 md:hidden" />
        <div className="mx-auto mt-4 max-w-lg text-lg text-parchment-300">{body}</div>
        {actions && <div className="mt-10 flex flex-wrap justify-center gap-4 max-md:mx-auto max-md:max-w-xs max-md:flex-col max-md:[&>*]:w-full max-md:[&>*]:py-3.5">{actions}</div>}
      </div>
    </section>
  )
}
