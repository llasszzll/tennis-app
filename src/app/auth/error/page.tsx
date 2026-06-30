"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { TennisBall } from "@/components/icons/TennisBall";
import { Button } from "@/components/ui/button";

const errorMessages: Record<string, { title: string; message: string }> = {
  CredentialsSignin: {
    title: "Invalid Credentials",
    message: "The email or password you entered is incorrect. Please try again.",
  },
  Configuration: {
    title: "Configuration Error",
    message: "There is a problem with the server configuration. Please contact support.",
  },
  AccessDenied: {
    title: "Access Denied",
    message: "You do not have permission to access this resource.",
  },
  Default: {
    title: "Authentication Error",
    message: "Something went wrong during authentication. Please try again.",
  },
};

function ErrorContent() {
  const searchParams = useSearchParams();
  const errorType = searchParams.get("error") || "Default";
  const error = errorMessages[errorType] || errorMessages.Default;

  return (
    <Card className="w-full max-w-md border-tennis-100 dark:border-tennis-800">
      <CardHeader className="text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/30">
          <TennisBall className="h-6 w-6 text-red-500" />
        </div>
        <CardTitle className="text-2xl text-tennis-800 dark:text-tennis-200">
          {error.title}
        </CardTitle>
        <CardDescription>{error.message}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <Link href="/auth/login">
          <Button className="w-full bg-tennis-600 hover:bg-tennis-700">
            Back to Sign In
          </Button>
        </Link>
        <Link href="/">
          <Button variant="outline" className="w-full border-tennis-300 text-tennis-700 hover:bg-tennis-50 dark:border-tennis-700 dark:text-tennis-300">
            Go Home
          </Button>
        </Link>
      </CardContent>
    </Card>
  );
}

export default function AuthErrorPage() {
  return (
    <div className="flex min-h-[80vh] items-center justify-center px-4">
      <Suspense fallback={
        <Card className="w-full max-w-md">
          <CardContent className="py-8 text-center text-muted-foreground">
            Loading...
          </CardContent>
        </Card>
      }>
        <ErrorContent />
      </Suspense>
    </div>
  );
}
