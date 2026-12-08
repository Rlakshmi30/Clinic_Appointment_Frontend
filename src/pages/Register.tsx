
import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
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
    { name: "name", label: "Full Name", type: "text" },
    { name: "email", label: "Email Address", type: "email" },
    { name: "phone", label: "Phone Number", type: "tel" },
    { name: "password", label: "Password", type: "password" },
    {
      name: "confirmPassword",
      label: "Confirm Password",
      type: "password"
    }
  ] as const;

  return (
    <main className="min-h-screen bg-gradient-to-br from-pink-50 to-purple-100 flex items-center justify-center p-5">

      <div className="w-full max-w-md bg-white rounded-3xl shadow-xl p-7">

        <h1 className="text-3xl font-bold text-purple-950">
          Create Account
        </h1>

        <p className="text-gray-500 mt-2 mb-6">
          Start your healthcare journey with ClinicCare.
        </p>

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
            className="w-full min-h-12 rounded-xl bg-gradient-to-r from-[#ad5389] to-[#3c1053] text-white font-semibold disabled:opacity-50"
          >
            {isSubmitting
              ? "Creating account..."
              : "Register"}
          </button>
        </form>

        <p className="text-center mt-5 text-gray-600">
          Already registered?{" "}
          <Link
            to="/login"
            className="text-purple-800 font-semibold"
          >
            Login
          </Link>
        </p>
      </div>
    </main>
  );
}
