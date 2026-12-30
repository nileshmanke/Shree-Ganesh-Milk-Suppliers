export default function EmptyState({ icon: Icon, title, description, action, compact = false }) {
  return (
    <div
      className={`flex flex-col items-center justify-center text-center ${
        compact ? 'py-8 px-4' : 'py-14 px-6'
      }`}
    >
      {Icon && (
        <div
          className={`${
            compact ? 'h-11 w-11 mb-3' : 'h-14 w-14 mb-4'
          } rounded-2xl bg-dairy-50 text-dairy-700 flex items-center justify-center border border-dairy-100`}
        >
          <Icon className={compact ? 'h-5 w-5' : 'h-6 w-6'} />
        </div>
      )}
      <h3 className={`${compact ? 'text-sm' : 'text-base'} font-semibold text-slate-900`}>
        {title}
      </h3>
      {description && (
        <p className="mt-1 text-sm text-slate-500 max-w-md leading-relaxed">
          {description}
        </p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
