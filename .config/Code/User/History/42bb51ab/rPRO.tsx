'use client'

import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'

function LandingPage() {
  const router = useRouter()

  return (
    <div><Button onClick={() => router.push('/auth')}>Get started</Button></div>
  )
}

export default LandingPage
