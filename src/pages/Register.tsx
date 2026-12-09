
import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AuthLayout } from '../components/ClinicShell';
import axios from "axios";

const schema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().email("Enter a valid email"),
  phone: z.string().regex(
    /^\d{10}$/,
    "Enter a 10-digit phone number"
  ),
  password: z.string().min(
    8,
    "Minimum 8 characters required"
  ).max(72),
  confirmPassword: z.string()
}).refine(
  data => data.password === data.confirmPassword,
  {
    message: "Passwords do not match",
    path: ["confirmPassword"]
  }
);

type RegisterInput = z.infer<typeof schema>;

export default function Register() {
  const navigate = useNavigate();
  const [error, setError] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting }
  } = useForm<RegisterInput>({
    resolver: zodResolver(schema)
  });

  const onSubmit = async (data: RegisterInput) => {
    setError("");

    try {
      await axios.post("/api/v1/auth/register", {
        name: data.name,
        email: data.email,
        phone: data.phone,
        password: data.password
      });

      navigate("/login");
    } catch (err) {
      setError(
        axios.isAxiosError(err)
          ? err.response?.data?.message ||
            "Registration failed"
          : "Something went wrong"
      );
    }
  };

  const fields = [
    { name: "name", label: "Full name", type: "text", placeholder: "As on your ID", autoComplete: "name" },
    { name: "email", label: "Email", type: "email", placeholder: "you@example.com", autoComplete: "email" },
    { name: "phone", label: "Mobile number", type: "tel", placeholder: "10-digit number", autoComplete: "tel-national" },
    { name: "password", label: "Password", type: "password", placeholder: "", autoComplete: "new-password" },
    {
      name: "confirmPassword",
      label: "Confirm password",
      type: "password",
      placeholder: "",
      autoComplete: "new-password"
    }
  ] as const;

  return (
    <AuthLayout register>
      <div className="clinic-auth-form">
        <h1>Create your account</h1>
        <p>For patients. Takes under a minute.</p>

        <form
          onSubmit={handleSubmit(onSubmit)}
          className="space-y-4"
        >
          {fields.map(field => (
            <div key={field.name}>
              <label
                htmlFor={field.name}
                className="block font-medium mb-1"
              >
                {field.label}
              </label>

              <input
                id={field.name}
                type={field.type}
                placeholder={field.placeholder}
                autoComplete={field.autoComplete}
                {...register(field.name)}
                className="w-full border border-gray-300 rounded-xl p-3 text-base focus:outline-purple-500"
              />

              {errors[field.name] && (
                <p className="text-red-600 text-sm mt-1">
                  {errors[field.name]?.message}
                </p>
              )}
            </div>
          ))}

          {error && (
            <p role="alert" className="text-red-600">
              {error}
            </p>
          )}

          <button
            disabled={isSubmitting}
            className="clinic-primary disabled:opacity-50"
          >
            {isSubmitting
              ? "Creating account..."
              : "Create account"}
          </button>
        </form>

        <p className="clinic-auth-switch">
          Already have an account?{" "}
          <Link
            to="/login"
            className="text-purple-800 font-semibold"
          >
            Log in
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
}
