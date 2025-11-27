
interface TopBarProps {
  title: string;
  subtitle?: string;
}

const TopBar = ({ title, subtitle }: TopBarProps) => {
  return (
    <div className="glass border-b border-border/50 px-6 py-3 flex items-center justify-between animate-fade-in">
      <div>
        <h1 className="text-xl font-bold bg-gradient-primary bg-clip-text text-transparent">
          {title}
        </h1>
      </div>
    </div>
  );
};

export default TopBar;
