import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { Link, useLocation } from "wouter";

const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

type LoginForm = z.infer<typeof loginSchema>;

export default function Login() {
  const [, setLocation] = useLocation();
  const { login } = useAuth();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);

  const form = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit = async (data: LoginForm) => {
    setIsLoading(true);
    try {
      await login(data.email, data.password);
      toast({
        title: "Success",
        description: "Login successful!",
      });
      setLocation("/dashboard");
    } catch (error) {
      toast({
        title: "Error",
        description: "Invalid credentials. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gcp-bg px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div className="text-center">
          <h2 className="mt-6 text-3xl font-bold text-gcp-dark">DataHive</h2>
          <p className="mt-2 text-sm text-gcp-gray">Sign in to your account</p>
        </div>
        <Card className="gcp-shadow">
          <CardContent className="p-8">
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-gcp-dark">Email address</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          type="email"
                          className="focus:ring-gcp-blue focus:border-gcp-blue"
                          disabled={isLoading}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-gcp-dark">Password</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          type="password"
                          className="focus:ring-gcp-blue focus:border-gcp-blue"
                          disabled={isLoading}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button
                  type="submit"
                  className="w-full bg-gcp-blue hover:bg-gcp-blue/90 text-white"
                  disabled={isLoading}
                >
                  {isLoading ? "Signing in..." : "Sign in"}
                </Button>
                <div className="text-center">
                  <Link href="/register">
                    <Button variant="link" className="text-gcp-blue hover:text-gcp-blue/80">
                      Don't have an account? Sign up
                    </Button>
                  </Link>
                </div>
              </form>
            </Form>

            {/* Demo Accounts */}
            <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
              <h3 className="text-sm font-semibold text-gcp-dark mb-3">Demo Accounts</h3>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between items-center p-2 bg-white rounded border">
                  <div>
                    <div className="font-medium text-gcp-dark">Admin Account</div>
                    <div className="text-gcp-gray">admin@datahive.com</div>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      form.setValue("email", "admin@datahive.com");
                      form.setValue("password", "admin123");
                    }}
                    className="text-xs"
                  >
                    Use
                  </Button>
                </div>
                <div className="flex justify-between items-center p-2 bg-white rounded border">
                  <div>
                    <div className="font-medium text-gcp-dark">User Account</div>
                    <div className="text-gcp-gray">john.doe@example.com</div>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      form.setValue("email", "john.doe@example.com");
                      form.setValue("password", "user123");
                    }}
                    className="text-xs"
                  >
                    Use
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
