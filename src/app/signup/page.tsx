import SignupForm from "@/components/SignupForm"


export default function RegisterPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-gray-100 p-3 sm:p-6">
        {/* Left Side - Form */}
        <div className="w-full max-w-2xl overflow-hidden rounded-lg bg-white p-5 shadow-lg sm:p-8">
          <SignupForm />
        </div>
    </main>
  )
}
