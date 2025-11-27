import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "./ui/dialog";
import { Button } from "./ui/button";
import { Progress } from "./ui/progress";
import { ScrollArea } from "./ui/scroll-area";
import { CheckCircle, XCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface BulkUserImportProps {
  open: boolean;
  onClose: () => void;
}

const USERS_TO_IMPORT = [
  { nickname: "DR RAFIQ", full_name: "DR MOHD RAFIQ HAKIM BIN RAMLEE", email: "rafekramlee@gmail.com", department: "DIRECTOR", position: "DIRECTOR", role: "admin" as const },
  { nickname: "DR IZZA", full_name: "DR NUR FARAH 'IZZATI BINTI MISARIDIN", email: "nadizza711@gmail.com", department: "DIRECTOR, PAYROLL MANAGEMENT, TRAINING & SOP MANAGEMENT", position: "DIRECTOR", role: "admin" as const },
  { nickname: "DR HANIS", full_name: "DR HANIS NABIHAH BINTI SHAARI", email: "hanisbihasaari@gmail.com", department: "TRAINING & SOP MANAGEMENT, INVENTORY MANAGEMENT", position: "DOCTOR", role: "user" as const },
  { nickname: "DR FARAH", full_name: "DR FARAH AIMAN BINTI NAZARI", email: "farahhnazarimy@gmail.com", department: "CONTENT AWARENESS MARKETING, TRAINING & SOP MANAGEMENT", position: "DOCTOR", role: "user" as const },
  { nickname: "RAIS", full_name: "MOHD RAIS HAKIM BIN RAMLEE", email: "rais25293@gmail.com", department: "INVENTORY MANAGEMENT, INFRASTRUCTURE/ASSET MAINTENANCE, EQUIPMENT MAINTENANCE, NEW ASSET MANAGEMENT, DIGITAL SYSTEM MANAGEMENT, PROCUREMENT INVENTORY, SCHEDULING MANAGEMENT", position: "ADMINISTRATIVE", role: "user" as const },
  { nickname: "RASYID", full_name: "MOHD RASYID HAKIM BIN RAMLEE", email: "rasyidramlee0511@gmail.com", department: "ACCOUNT RECEIVABLE, INFRASTRUCTURE/ASSET MAINTENANCE, EQUIPMENT MAINTENANCE, NEW ASSET MANAGEMENT, DIGITAL SYSTEM MANAGEMENT, HEALTH BENEFIT, PAYROLL MANAGEMENT, TRAINING & SOP MANAGEMENT, ASSET SECURITY, SCHEDULING MANAGEMENT", position: "ADMINISTRATIVE", role: "user" as const },
  { nickname: "NADIRAH", full_name: "NUR NADIRAH BINTI MOHD ROSLAN", email: "nadirahroslan1505@gmail.com", department: "NEW USER MARKETING, DATABASE MARKETING CRM, CONTENT AWARENESS MARKETING, DIGITAL SYSTEM MANAGEMENT, NEW ASSET MANAGEMENT", position: "MARKETING", role: "user" as const },
  { nickname: "AISHAH", full_name: "NURAISHAH BINTI ROSELAN", email: "nuraishahroselan@gmail.com", department: "OPERATION, EQUIPMENT MAINTENANCE, DAILY ROUTINE PREPARATION", position: "SENIOR CLINIC ASSISTANT", role: "user" as const },
  { nickname: "QISTINA", full_name: "NUR'QISTINA ELIESYA BINTI ZAINAL", email: "qistinaeliesya17@gmail.com", department: "OPERATION, DAILY ROUTINE PREPARATION, INVENTORY MANAGEMENT", position: "SENIOR CLINIC ASSISTANT", role: "user" as const },
  { nickname: "SHIMA", full_name: "NOOR HASHIMAH BINTI ISMAIL", email: "shimaismail1004@gmail.com", department: "OPERATION, TRAINING & SOP MANAGEMENT, INVENTORY MANAGEMENT, PROCUREMENT INVENTORY, DAILY ROUTINE PREPARATION", position: "SUPERVISOR", role: "user" as const },
  { nickname: "IDZNI", full_name: "NURUL IDZNI HAKIM BINTI KAMAL HAKIM", email: "idzni201@gmail.com", department: "ACCOUNT RECEIVABLE, TRAINING & SOP MANAGEMENT, OPERATION", position: "ADMINISTRATIVE", role: "user" as const },
  { nickname: "FATIN", full_name: "NUR FATIN NADHIRA BT AHMAD DAIK", email: "atinadh99@gmail.com", department: "OPERATION, TRAINING & SOP MANAGEMENT, INVENTORY MANAGEMENT, PROCUREMENT INVENTORY, DAILY ROUTINE PREPARATION", position: "SUPERVISOR", role: "user" as const },
  { nickname: "FAIZAM", full_name: "NORFAIZAM BINTI MOHD ZAMRI", email: "ejapinky89ka@gmail.com", department: "OPERATION, RADIOGRAPHY, INFRASTRUCTURE/ASSET MAINTENANCE, TRAINING & SOP MANAGEMENT", position: "RADIOGRAPHER & CLINIC ASSISTANT", role: "user" as const },
  { nickname: "ANIS", full_name: "ANIS SYAFIKAH BT MOHAMAD", email: "anissyafikah180@gmail.com", department: "OPERATION, INVENTORY MANAGEMENT, DAILY ROUTINE PREPARATION, EQUIPMENT MAINTENANCE", position: "CLINIC ASSISTANT", role: "user" as const },
  { nickname: "AINAA", full_name: "NUR AINAA ATHIRAH BINTI MOHD ZAINUDDIN", email: "nurainaaathirah05@gmail.com", department: "OPERATION, RADIOGRAPHY, INFRASTRUCTURE/ASSET MAINTENANCE, EQUIPMENT MAINTENANCE, TRAINING & SOP MANAGEMENT", position: "RADIOGRAPHER & CLINIC ASSISTANT", role: "user" as const },
  { nickname: "HAZIQ", full_name: "MOHAMAD AMIRUL HAZIQ BIN ZULFAKAR", email: "amirulhaziq0315@gmail.com", department: "ACCOUNT RECEIVABLE, ACCOUNT PAYABLE, ASSET SECURITY", position: "ACCOUNTING", role: "user" as const },
  { nickname: "NASUHA", full_name: "CHE SAIDATUL NASUHA BINTI CHE SOFIAN", email: "chesaidatulnasuha@gmail.com", department: "OPERATION, DAILY ROUTINE PREPARATION, NEW ASSET MANAGEMENT, INVENTORY MANAGEMENT", position: "CLINIC ASSISTANT", role: "user" as const },
  { nickname: "AMIRA", full_name: "NUR AMIRA HUSNA BINTI HASMAWI", email: "lunaamiraa86@gmail.com", department: "DATABASE MARKETING CRM, NEW USER MARKETING, OPERATION, DAILY ROUTINE PREPARATION", position: "MARKETING", role: "user" as const },
  { nickname: "SYAFIQAH", full_name: "NUR SYAFIQAH", email: "syafiqahzainal814@gmail.com", department: "OPERATION, EQUIPMENT MAINTENANCE, TRAINING & SOP MANAGEMENT, DAILY ROUTINE PREPARATION, INVENTORY MANAGEMENT", position: "MEDICAL ASSISTANT", role: "user" as const },
  { nickname: "DR ALIA", full_name: "DR NUR ALIA BINTI ABDUL AZIZ", email: "aliaaziz12@gmail.com", department: "DOCTOR, TRAINING & SOP MANAGEMENT, INVENTORY MANAGEMENT, CONTENT AWARENESS MARKETING", position: "DOCTOR", role: "user" as const },
  { nickname: "DR FAIZUL", full_name: "AHMAD FAIZUL BIN MOHD HANAPIAH", email: "samanosuke_04@yahoo.com", department: "DOCTOR, TRAINING & SOP MANAGEMENT, CONTENT AWARENESS MARKETING", position: "DOCTOR", role: "user" as const },
  { nickname: "SUHADA", full_name: "NOR FATIHAH SUHADA BINTI MOHD TARMIZI", email: "spdk39fatihah@gmail.com", department: "OPERATION, TRAINING & SOP MANAGEMENT, INVENTORY MANAGEMENT, DAILY ROUTINE PREPARATION", position: "MEDICAL ASSISTANT", role: "user" as const },
  { nickname: "HAFIZ", full_name: "MUHAMMAD HAFIZ BIN MD JAIS", email: "muhdhafiz151004@gmail.com", department: "OPERATION, TRAINING & SOP MANAGEMENT, INVENTORY MANAGEMENT, DAILY ROUTINE PREPARATION, RADIOGRAPHY", position: "RADIOGRAPHER & CLINIC ASSISTANT", role: "user" as const },
  { nickname: "SHAMIRA", full_name: "SHAMIRA LIAYANA BINTI SHAMSUL", email: "syafalyna0@gmail.com", department: "OPERATION, TRAINING & SOP MANAGEMENT, INVENTORY MANAGEMENT, DAILY ROUTINE PREPARATION, RADIOGRAPHY", position: "CLINIC ASSISTANT", role: "user" as const },
  { nickname: "AFIQAH", full_name: "NUR AFIQAH BINTI ZULKIFLI", email: "ikazuee04@gmail.com", department: "OPERATION, TRAINING & SOP MANAGEMENT, INVENTORY MANAGEMENT, DAILY ROUTINE PREPARATION, RADIOGRAPHY", position: "CLINIC ASSISTANT", role: "user" as const },
];

const BulkUserImport = ({ open, onClose }: BulkUserImportProps) => {
  const { toast } = useToast();
  const [importing, setImporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [results, setResults] = useState<Array<{ user: string; success: boolean; message: string }>>([]);

  const handleImport = async () => {
    setImporting(true);
    setResults([]);
    setProgress(0);

    const newResults: Array<{ user: string; success: boolean; message: string }> = [];

    // Get session for authentication
    const { data: { session } } = await supabase.auth.getSession();
    
    if (!session) {
      toast({
        title: "Error",
        description: "Not authenticated",
        variant: "destructive",
      });
      setImporting(false);
      return;
    }

    for (let i = 0; i < USERS_TO_IMPORT.length; i++) {
      const user = USERS_TO_IMPORT[i];
      
      try {
        const response = await fetch(
          `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/create-user`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${session.access_token}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              email: user.email,
              full_name: user.full_name,
              department: user.department,
              position: user.position,
              role: user.role,
            }),
          }
        );

        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.error || "Failed to create user");
        }

        newResults.push({
          user: `${user.nickname} (${user.email})`,
          success: true,
          message: result.temporary_password 
            ? `Password: ${result.temporary_password}` 
            : "Created successfully",
        });
      } catch (error: any) {
        newResults.push({
          user: `${user.nickname} (${user.email})`,
          success: false,
          message: error.message || "Failed to create",
        });
      }

      setProgress(((i + 1) / USERS_TO_IMPORT.length) * 100);
      setResults([...newResults]);

      // Small delay to avoid overwhelming the server
      await new Promise(resolve => setTimeout(resolve, 800));
    }

    setImporting(false);
    
    toast({
      title: "Import Complete",
      description: `Successfully created ${newResults.filter(r => r.success).length} out of ${USERS_TO_IMPORT.length} users`,
    });
  };

  const successCount = results.filter(r => r.success).length;
  const failureCount = results.filter(r => !r.success).length;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="glass max-w-2xl max-h-[80vh]">
        <DialogHeader>
          <DialogTitle>Bulk User Import</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="p-4 rounded-lg bg-background/50 border border-border">
            <p className="text-sm text-muted-foreground mb-2">
              Ready to import <span className="font-semibold text-foreground">{USERS_TO_IMPORT.length} users</span>
            </p>
            <p className="text-xs text-muted-foreground mb-4">
              Each user will receive a temporary password that must be changed on first login. Make note of the passwords shown in the results.
            </p>
            
            {!importing && results.length === 0 && (
              <Button 
                onClick={handleImport} 
                className="w-full bg-gradient-primary hover:opacity-90"
              >
                Start Import
              </Button>
            )}
          </div>

          {importing && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span>Importing users...</span>
                <span className="font-semibold">{Math.round(progress)}%</span>
              </div>
              <Progress value={progress} className="h-2" />
            </div>
          )}

          {results.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center gap-4 text-sm">
                <span className="flex items-center gap-1 text-green-500">
                  <CheckCircle className="w-4 h-4" />
                  Success: {successCount}
                </span>
                <span className="flex items-center gap-1 text-red-500">
                  <XCircle className="w-4 h-4" />
                  Failed: {failureCount}
                </span>
              </div>

              <ScrollArea className="h-[300px] rounded-lg border border-border p-4">
                <div className="space-y-2">
                  {results.map((result, index) => (
                    <div
                      key={index}
                      className="flex items-start gap-2 text-sm p-2 rounded bg-background/30"
                    >
                      {result.success ? (
                        <CheckCircle className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                      ) : (
                        <XCircle className="w-4 h-4 text-red-500 mt-0.5 flex-shrink-0" />
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate">{result.user}</p>
                        <p className={`text-xs ${result.success ? 'text-green-500' : 'text-red-500'}`}>
                          {result.message}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </div>
          )}

          {!importing && results.length > 0 && (
            <Button onClick={onClose} variant="outline" className="w-full">
              Close
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default BulkUserImport;
