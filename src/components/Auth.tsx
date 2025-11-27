import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "./ui/button";
import { useToast } from "@/hooks/use-toast";
import { Chrome } from "lucide-react";

const Auth = () => {
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handleGoogleLogin = async () => {
    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.origin,
        }
      });
      
      if (error) throw error;
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="glass card-glow w-full max-w-md p-8 rounded-2xl">
        <div className="text-center mb-8">
          <div className="mb-6">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-primary flex items-center justify-center glow">
              <span className="text-white font-bold text-2xl">JK</span>
            </div>
          </div>
          <h1 className="text-3xl font-bold bg-gradient-primary bg-clip-text text-transparent mb-2">
            Jin Korporat
          </h1>
          <p className="text-muted-foreground">
            Project Management System
          </p>
        </div>

        <div className="space-y-4">
          <Button 
            onClick={handleGoogleLogin} 
            className="w-full glow relative"
            disabled={loading}
            size="lg"
          >
            <Chrome className="w-5 h-5 mr-3" />
            {loading ? "Connecting..." : "Sign in with Google"}
          </Button>

          <p className="text-xs text-center text-muted-foreground">
            Use your Google account to sign in securely
          </p>
        </div>
      </div>
    </div>
  );
};

export default Auth;
