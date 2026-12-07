import { useState } from 'react'
import { Pressable, ScrollView, Text, View, useColorScheme } from 'react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'
import { registerRootComponent } from 'expo'
import { SuperPlot } from '@supersolutions/super-plot-react-native'
import { SuperPlotCard } from '@supersolutions/super-plot-react-native/card'

const line = {
  type: 'line', title: 'Order volume', x: 'day', y: 'orders', series: 'market',
  zoom: 'xy', brush: 'xy',
  data: Array.from({ length: 28 }, (_, day) => ([
    { day: day + 1, orders: 95 + 2 * day + Math.round(Math.sin(day * .8) * 12), market: 'Taiwan' },
    { day: day + 1, orders: 58 + 3 * day + Math.round(Math.cos(day * .5) * 8), market: 'USA' }
  ])).flat()
}

const cases = {
  Line: line,
  Scatter: {
    type: 'scatter', title: 'Response time by order size', x: 'size', y: 'time', series: 'market',
    data: line.data.map((row, index) => ({ size: 9 + index * 3, time: row.orders / (index % 7 + 2), market: row.market }))
  },
  Heatmap: {
    type: 'heatmap', title: 'Orders by day and market', x: 'day', y: 'market', value: 'orders',
    data: line.data.filter(row => row.day <= 7)
  },
  Map: { type: 'choropleth', title: 'Unsupported map example', data: [] }
}
const tabs = ['Line', 'Scatter', 'Heatmap', 'Map', 'Card'] as const

export function PlotExample() {
  const [active, setActive] = useState<(typeof tabs)[number]>('Line')
  const dark = useColorScheme() === 'dark'
  const background = dark ? '#171923' : '#ffffff'
  const color = dark ? '#edf0fb' : '#182032'
  return <GestureHandlerRootView style={{ flex: 1 }}>
    <SafeAreaProvider>
      <SafeAreaView style={{ flex: 1, backgroundColor: background }}>
        <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
          <Text accessibilityRole="header" style={{ color, fontSize: 22, fontWeight: '700' }}>Super Plot</Text>
          <View accessibilityRole="tablist" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {tabs.map(item => <Pressable
              key={item} accessibilityRole="tab" accessibilityState={{ selected: item === active }}
              onPress={() => setActive(item)}
              style={{ minHeight: 48, justifyContent: 'center', paddingHorizontal: 12,
                borderRadius: 12, backgroundColor: item === active ? (dark ? '#242842' : '#eff1fb') : background }}>
              <Text style={{ color }}>{item}</Text>
            </Pressable>)}
          </View>
          {active === 'Card'
            ? <SuperPlotCard context={{ theme: dark ? 'dark' : 'light', placement: 'inline' }}
                spec={{ kind: 'super.plot', title: 'Order card', alt: 'Orders by market over 28 days', spec: line }} />
            : <SuperPlot key={active} spec={cases[active]} dataTable />}
        </ScrollView>
      </SafeAreaView>
    </SafeAreaProvider>
  </GestureHandlerRootView>
}

registerRootComponent(PlotExample)
