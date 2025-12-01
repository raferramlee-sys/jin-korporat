import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      }
    );

    // Verify the requesting user is an admin
    const authHeader = req.headers.get("Authorization")!;
    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: userError } = await supabaseAdmin.auth.getUser(token);

    if (userError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Check if user is admin
    const { data: roleData } = await supabaseAdmin
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .eq("role", "admin")
      .maybeSingle();

    if (!roleData) {
      return new Response(JSON.stringify({ error: "Forbidden: Admin access required" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { email, full_name, department, position, role, password } = await req.json();

    // Check if user already exists
    const { data: existingAuthUser } = await supabaseAdmin.auth.admin.listUsers();
    const userExists = existingAuthUser?.users?.find(u => u.email === email);

    let userId: string;
    let temporaryPassword: string | null = null;

    if (userExists) {
      // User already exists in auth, just update their profile
      userId = userExists.id;
      
      // Update profile with additional info
      await supabaseAdmin
        .from("profiles")
        .update({
          full_name,
          department: department || null,
          position: position || null,
          force_password_change: false, // Don't force password change for existing users
        })
        .eq("id", userId);

    } else {
      // Create new auth user
      // Use provided password if available (and valid), otherwise generate temporary one
      const shouldForcePasswordChange = !password || password.length < 6;
      
      if (shouldForcePasswordChange) {
        temporaryPassword = `TempPass${Math.random().toString(36).slice(-8)}!`;
      }
      
      const actualPassword = shouldForcePasswordChange ? temporaryPassword : password;
      
      const { data: newUser, error: createError } = await supabaseAdmin.auth.admin.createUser({
        email,
        password: actualPassword,
        email_confirm: true, // Auto-confirm email
        user_metadata: {
          full_name,
          department: department || null,
          position: position || null,
        },
      });

      if (createError) {
        return new Response(JSON.stringify({ error: createError.message }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      userId = newUser.user.id;

      // Update profile with force_password_change flag if needed
      await supabaseAdmin
        .from("profiles")
        .update({
          force_password_change: shouldForcePasswordChange, // Only force if no valid password provided
        })
        .eq("id", userId);
    }

    // Update role
    // Delete existing role
    await supabaseAdmin
      .from("user_roles")
      .delete()
      .eq("user_id", userId);

    // Insert new role
    await supabaseAdmin
      .from("user_roles")
      .insert({
        user_id: userId,
        role: role,
      });

    const response: any = {
      success: true,
      user_id: userId,
    };

    if (temporaryPassword) {
      response.temporary_password = temporaryPassword;
      response.message = "New user created successfully";
      
      // Send welcome email to new user
      try {
        const emailResponse = await fetch(`${Deno.env.get("SUPABASE_URL")}/functions/v1/send-notification-email`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")}`,
          },
          body: JSON.stringify({
            to: email,
            type: "welcome_user",
            data: {
              full_name: full_name,
              email: email,
              department: department || null,
              position: position || null,
              temporary_password: temporaryPassword,
            },
          }),
        });

        if (emailResponse.ok) {
          console.log(`Welcome email sent to ${email}`);
        } else {
          console.error(`Failed to send welcome email to ${email}:`, await emailResponse.text());
        }
      } catch (emailError) {
        console.error(`Error sending welcome email to ${email}:`, emailError);
      }
    } else {
      response.message = "Existing user profile updated successfully";
    }

    return new Response(
      JSON.stringify(response),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    return new Response(JSON.stringify({ error: errorMessage }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});