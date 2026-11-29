import animate from "tailwindcss-animate";

/** @type {import('tailwindcss').Config} */
export default {
    darkMode: ["class"],
    content: ["./index.html", "./src/**/*.{ts,tsx,js,jsx}"],
  theme: {
  	extend: {
  		opacity: Object.fromEntries(Array.from({ length: 101 }, (_, i) => [i, `${i / 100}`])),
  		borderRadius: {
  			lg: 'var(--radius)',
  			md: 'calc(var(--radius) - 2px)',
  			sm: 'calc(var(--radius) - 4px)'
  		},
  		colors: {
  			background: 'hsl(var(--background))',
  			foreground: 'hsl(var(--foreground))',
  			brand: {
  				DEFAULT: 'hsl(var(--brand) / <alpha-value>)',
  				foreground: 'hsl(var(--brand-foreground) / <alpha-value>)',
  				blue: {
  					DEFAULT: 'hsl(var(--brand-blue) / <alpha-value>)',
  					ink: 'hsl(var(--brand-blue-ink) / <alpha-value>)'
  				},
  				cyan: {
  					DEFAULT: 'hsl(var(--brand-cyan) / <alpha-value>)',
  					ink: 'hsl(var(--brand-cyan-ink) / <alpha-value>)'
  				},
  				green: {
  					DEFAULT: 'hsl(var(--brand-green) / <alpha-value>)',
  					ink: 'hsl(var(--brand-green-ink) / <alpha-value>)'
  				},
  				yellow: {
  					DEFAULT: 'hsl(var(--brand-yellow) / <alpha-value>)',
  					ink: 'hsl(var(--brand-yellow-ink) / <alpha-value>)'
  				},
  				violet: {
  					DEFAULT: 'hsl(var(--brand-violet) / <alpha-value>)',
  					ink: 'hsl(var(--brand-violet-ink) / <alpha-value>)'
  				},
  				orange: {
  					DEFAULT: 'hsl(var(--brand-orange) / <alpha-value>)',
  					ink: 'hsl(var(--brand-orange-ink) / <alpha-value>)'
  				},
  				pink: {
  					DEFAULT: 'hsl(var(--brand-pink) / <alpha-value>)',
  					ink: 'hsl(var(--brand-pink-ink) / <alpha-value>)'
  				}
  			},
  			teal: {
  				DEFAULT: 'hsl(var(--teal))',
  				foreground: 'hsl(var(--teal-foreground))'
  			},
  			success: {
  				DEFAULT: 'hsl(var(--success))',
  				foreground: 'hsl(var(--success-foreground))'
  			},
  			warning: {
  				DEFAULT: 'hsl(var(--warning))',
  				foreground: 'hsl(var(--warning-foreground))'
  			},
  			workspace: 'hsl(var(--workspace))',
  			navy: {
  				DEFAULT: 'hsl(var(--navy))',
  				foreground: 'hsl(var(--navy-foreground))'
  			},
  			card: {
  				DEFAULT: 'hsl(var(--card))',
  				foreground: 'hsl(var(--card-foreground))'
  			},
  			popover: {
  				DEFAULT: 'hsl(var(--popover))',
  				foreground: 'hsl(var(--popover-foreground))'
  			},
  			primary: {
  				DEFAULT: 'hsl(var(--primary))',
  				foreground: 'hsl(var(--primary-foreground))'
  			},
  			secondary: {
  				DEFAULT: 'hsl(var(--secondary))',
  				foreground: 'hsl(var(--secondary-foreground))'
  			},
  			muted: {
  				DEFAULT: 'hsl(var(--muted))',
  				foreground: 'hsl(var(--muted-foreground))'
  			},
  			accent: {
  				DEFAULT: 'hsl(var(--accent))',
  				foreground: 'hsl(var(--accent-foreground))'
  			},
  			destructive: {
  				DEFAULT: 'hsl(var(--destructive))',
  				foreground: 'hsl(var(--destructive-foreground))'
  			},
  			border: 'hsl(var(--border))',
  			input: 'hsl(var(--input))',
  			ring: 'hsl(var(--ring))',
  			chart: {
  				'1': 'hsl(var(--chart-1))',
  				'2': 'hsl(var(--chart-2))',
  				'3': 'hsl(var(--chart-3))',
  				'4': 'hsl(var(--chart-4))',
  				'5': 'hsl(var(--chart-5))'
  			},
  			sidebar: {
  				DEFAULT: 'hsl(var(--sidebar-background))',
  				foreground: 'hsl(var(--sidebar-foreground))',
  				primary: 'hsl(var(--sidebar-primary))',
  				'primary-foreground': 'hsl(var(--sidebar-primary-foreground))',
  				accent: 'hsl(var(--sidebar-accent))',
  				'accent-foreground': 'hsl(var(--sidebar-accent-foreground))',
  				border: 'hsl(var(--sidebar-border))',
  				ring: 'hsl(var(--sidebar-ring))'
  			}
  		},
  		boxShadow: {
  			card: '0 1px 2px 0 rgb(15 23 42 / 0.04), 0 1px 3px 0 rgb(15 23 42 / 0.06)',
  			pop: '0 12px 28px -12px rgb(15 23 42 / 0.22), 0 2px 6px -2px rgb(15 23 42 / 0.08)',
  			float: '0 24px 56px -28px rgb(15 23 42 / 0.38)'
  		},
  		fontFamily: {
  			heading: ['var(--font-heading)'],
  			body: ['var(--font-body)'],
  			display: ['var(--font-display)'],
  			mono: ['var(--font-mono)']
  		},
  		keyframes: {
  			'accordion-down': {
  				from: {
  					height: '0'
  				},
  				to: {
  					height: 'var(--radix-accordion-content-height)'
  				}
  			},
  			'accordion-up': {
  				from: {
  					height: 'var(--radix-accordion-content-height)'
  				},
  				to: {
  					height: '0'
  				}
  			},
  			'ui-pop': {
  				from: { opacity: '0', transform: 'translateY(-4px) scale(0.985)' },
  				to: { opacity: '1', transform: 'translateY(0) scale(1)' }
  			},
  			'ui-fade': {
  				from: { opacity: '0' },
  				to: { opacity: '1' }
  			}
  		},
  		animation: {
  			'accordion-down': 'accordion-down 0.2s ease-out',
  			'accordion-up': 'accordion-up 0.2s ease-out',
  			'ui-pop': 'ui-pop 0.14s cubic-bezier(0.22, 1, 0.36, 1) both',
  			'ui-fade': 'ui-fade 0.16s ease-out both'
  		}
  	}
  },
  plugins: [animate],
}
