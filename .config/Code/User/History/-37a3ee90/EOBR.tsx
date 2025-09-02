import { useRouter } from 'next/navigation'

function AuthPage() {
  const router = useRouter()
  return (
    <div>
      {/* Auth logic */}
      <button onClick={() => router.push('/dashboard')}>
        Log In
      </button>
      <button onClick={() => router.push('/')}>
        Back
      </button>
    </div>
  )
}

export default AuthPage;
