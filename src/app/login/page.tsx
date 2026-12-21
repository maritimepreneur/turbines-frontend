import LoginForm from "@/components/LoginForm"


export default function LoginPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-gray-100 p-3 sm:p-6">
        {/* Left Side - Form */}
        <div className="w-full max-w-sm overflow-hidden rounded-lg bg-white p-5 shadow-lg sm:p-8">
          <LoginForm />
        </div>
    </main>
  )
}
