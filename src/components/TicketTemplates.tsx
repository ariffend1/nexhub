import { FileText, Cpu, Wifi, Printer, Monitor } from 'lucide-react'

export interface TicketTemplate {
    id: string
    title: string
    description: string
    priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'
    icon: any
}

const templates: TicketTemplate[] = [
    {
        id: 'printer-issue',
        title: 'Printer Not Working',
        description: 'The printer is not responding or paper is jammed. Please specify the printer name/location.',
        priority: 'MEDIUM',
        icon: Printer
    },
    {
        id: 'internet-slow',
        title: 'Internet Connection Issue',
        description: 'Internet connection is very slow or intermittent. Cannot access internal sites.',
        priority: 'HIGH',
        icon: Wifi
    },
    {
        id: 'software-install',
        title: 'Software Installation Request',
        description: 'Request to install specific software. Please name the software and version required.',
        priority: 'LOW',
        icon: FileText
    },
    {
        id: 'hardware-fault',
        title: 'Hardware Fault',
        description: 'Detailed description of the hardware issue (e.g. monitor flickering, keyboard broken).',
        priority: 'HIGH',
        icon: Cpu
    },
    {
        id: 'vpn-access',
        title: 'VPN Access Request',
        description: 'Request for VPN access to internal network. Please specify duration and justification.',
        priority: 'MEDIUM',
        icon: Monitor
    }
]

interface TicketTemplatesProps {
    onSelect: (template: TicketTemplate) => void
}

export default function TicketTemplates({ onSelect }: TicketTemplatesProps) {
    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 mb-6">
            {templates.map(template => (
                <button
                    key={template.id}
                    type="button"
                    onClick={() => onSelect(template)}
                    className="flex flex-col items-start p-3 bg-white border border-slate-200 rounded-xl hover:border-blue-500 hover:bg-blue-50 transition-all text-left group h-full"
                >
                    <div className="flex items-center gap-2 mb-2 w-full">
                        <div className="p-2 bg-slate-100 rounded-lg group-hover:bg-blue-100 text-slate-600 group-hover:text-blue-600 transition-colors">
                            <template.icon className="w-4 h-4" />
                        </div>
                        <span className="font-semibold text-slate-900 text-sm group-hover:text-blue-700 flex-1 truncate">
                            {template.title}
                        </span>
                        <span className={`text-[10px] px-1.5 py-0.5 rounded font-bold ${template.priority === 'CRITICAL' ? 'bg-red-100 text-red-700' :
                            template.priority === 'HIGH' ? 'bg-orange-100 text-orange-700' :
                                template.priority === 'MEDIUM' ? 'bg-blue-100 text-blue-700' :
                                    'bg-slate-100 text-slate-700'
                            }`}>
                            {template.priority}
                        </span>
                    </div>
                    <p className="text-xs text-slate-500 line-clamp-2">
                        {template.description}
                    </p>
                </button>
            ))}
        </div>
    )
}
