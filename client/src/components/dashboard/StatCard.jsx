import { motion } from 'framer-motion';
import { TrendingUp, TrendingDown } from 'lucide-react';

export default function StatCard({ icon: Icon, label, value, color = 'primary', trend, trendValue, index = 0 }) {
  const colorMap = {
    primary: { bg: 'bg-primary-50',  icon: 'text-primary-600',  iconBg: 'bg-primary-100'  },
    green:   { bg: 'bg-green-50',    icon: 'text-green-600',    iconBg: 'bg-green-100'    },
    yellow:  { bg: 'bg-yellow-50',   icon: 'text-yellow-600',   iconBg: 'bg-yellow-100'   },
    red:     { bg: 'bg-red-50',      icon: 'text-red-600',      iconBg: 'bg-red-100'      },
    purple:  { bg: 'bg-purple-50',   icon: 'text-purple-600',   iconBg: 'bg-purple-100'   },
    blue:    { bg: 'bg-blue-50',     icon: 'text-blue-600',     iconBg: 'bg-blue-100'     },
  };
  const c = colorMap[color] || colorMap.primary;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1 }}
      className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-shadow"
    >
      <div className="flex items-start justify-between mb-4">
        <div className={`w-12 h-12 rounded-xl ${c.iconBg} flex items-center justify-center`}>
          <Icon className={`w-6 h-6 ${c.icon}`} />
        </div>
        {trend !== undefined && (
          <div className={`flex items-center gap-1 text-xs font-semibold px-2 py-1 rounded-full ${
            trend >= 0 ? 'text-green-700 bg-green-50' : 'text-red-700 bg-red-50'
          }`}>
            {trend >= 0
              ? <TrendingUp className="w-3 h-3" />
              : <TrendingDown className="w-3 h-3" />
            }
            {Math.abs(trendValue || trend)}%
          </div>
        )}
      </div>
      <p className="text-3xl font-display font-extrabold text-gray-900 mb-1">{value}</p>
      <p className="text-sm text-gray-500 font-medium">{label}</p>
    </motion.div>
  );
}
