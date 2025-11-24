import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface TabSelectorProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

const TabSelector = ({ activeTab, onTabChange }: TabSelectorProps) => {
  return (
    <div className="flex items-center gap-4 px-6 py-4 border-b border-border/50">
      <Tabs value={activeTab} onValueChange={onTabChange} className="w-full">
        <TabsList className="glass">
          <TabsTrigger value="projects" className="data-[state=active]:glow">
            <span className="relative">
              Project Management
            </span>
          </TabsTrigger>
          <TabsTrigger value="routines" className="data-[state=active]:glow">
            <span className="relative">
              Routine Taskboard
            </span>
          </TabsTrigger>
        </TabsList>
      </Tabs>
    </div>
  );
};

export default TabSelector;
