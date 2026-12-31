tailwind.config = {
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        display: ['Syne', 'sans-serif'],
        body: ['DM Sans', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace']
      },
      keyframes: {
        gradShift: { '0%,100%': { backgroundPosition: '0% 50%' }, '50%': { backgroundPosition: '100% 50%' } },
        blob: { '0%,100%': { borderRadius: '60% 40% 30% 70%/60% 30% 70% 40%' }, '50%': { borderRadius: '30% 60% 70% 40%/50% 60% 30% 60%' } },
        aurora: { '0%,100%': { opacity: '.6', transform: 'scale(1) translate(0,0)' }, '50%': { opacity: '.5', transform: 'scale(.97) translate(-1%,2%)' } },
        floatUp: { '0%': { transform: 'translateY(0)', opacity: '.5' }, '100%': { transform: 'translateY(-120px)', opacity: '0' } },
        marquee: { '0%': { transform: 'translateX(0)' }, '100%': { transform: 'translateX(-50%)' } },
        pulseDot: { '0%,100%': { boxShadow: '0 0 0 0 rgba(99,102,241,.5)' }, '70%': { boxShadow: '0 0 0 12px rgba(99,102,241,0)' } },
        flowLine: { '0%': { transform: 'translateY(-100%)' }, '100%': { transform: 'translateY(100%)' } },
        lanyardIdle: { '0%,100%': { transform: 'translateX(-50%) rotate(-.8deg)' }, '50%': { transform: 'translateX(-50%) rotate(.8deg)' } },
        fadeUp: { 'from': { opacity: '0', transform: 'translateY(24px)' }, 'to': { opacity: '1', transform: 'translateY(0)' } }
      },
      animation: {
        gradShift: 'gradShift 14s ease infinite',
        blob: 'blob 14s infinite ease-in-out',
        'blob-d1': 'blob 14s 2s infinite ease-in-out',
        'blob-d2': 'blob 14s 4.5s infinite ease-in-out',
        aurora: 'aurora 12s ease-in-out infinite',
        'aurora-r': 'aurora 16s ease-in-out infinite reverse',
        'aurora-s': 'aurora 20s ease-in-out infinite',
        floatUp: 'floatUp 6s infinite ease-in-out',
        marquee: 'marquee 24s linear infinite',
        pulseDot: 'pulseDot 2.5s infinite',
        flowLine: 'flowLine 3.5s linear infinite',
        lanyardIdle: 'lanyardIdle 4s ease-in-out infinite',
        fadeUp: 'fadeUp .6s ease both'
      }
    }
  }
};
