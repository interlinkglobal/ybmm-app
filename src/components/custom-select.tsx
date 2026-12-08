import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

type Option = { value: string; label: string; lang?: string; disabled?: boolean };

type CustomSelectProps = {
  options: readonly Option[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  name?: string;
  required?: boolean;
  disabled?: boolean;
  placeholder?: string;
  className?: string;
  "aria-label": string;
};

export function CustomSelect({ options, placeholder, className, "aria-label": label, ...props }: CustomSelectProps) {
  return (
    <Select {...props}>
      <SelectTrigger aria-label={label} className={cn("h-auto min-h-9 gap-2", className)}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {options.map(option => (
          <SelectItem key={option.value} value={option.value} lang={option.lang} disabled={option.disabled}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
