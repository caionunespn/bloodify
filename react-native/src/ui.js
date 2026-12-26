import { createContext, memo, useContext, useEffect, useRef, useState } from 'react'
import { Animated, PanResponder, Pressable, Text } from 'react-native'

export const Tap = ({ scale = 1, dim = 1, style, ...rest }) => (
  <Pressable {...rest} style={({ pressed }) => [style, pressed && { transform: [{ scale }], opacity: dim }]} />
)
export const Label = memo(({ size = 13, color, weight, anton, line, lines, style, children }) => (
  <Text numberOfLines={lines} style={[{ fontSize: size, color, fontWeight: weight, lineHeight: line, fontFamily: anton ? 'Anton' : undefined }, style]}>{children}</Text>
))
export const SMOOTH = { stiffness: 170, damping: 26 }, SNAPPY = { stiffness: 420, damping: 32 }, BOUNCY = { stiffness: 260, damping: 14 }
export function useSpring(to, motion, native = true) {
  const value = useRef(new Animated.Value(to)).current
  useEffect(() => { Animated.spring(value, { toValue: to, mass: 1, ...motion, useNativeDriver: native }).start() }, [to])
  return value
}
export const Lang = createContext(false)
export const useTr = () => {
  const pt = useContext(Lang)
  return (en, br) => (pt ? br : en)
}
// run(phase, x, speed): phase is start, move, lift or cancel, and speed is in points per second
export function useDrag(run) {
  const latest = useRef(run)
  latest.current = run
  return useRef(PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 6 && Math.abs(g.dx) > Math.abs(g.dy),
    onPanResponderGrant: () => latest.current('start', 0, 0),
    onPanResponderMove: (_, g) => latest.current('move', g.dx, g.vx * 1000),
    onPanResponderRelease: (_, g) => latest.current('lift', g.dx, g.vx * 1000),
    onPanResponderTerminate: () => latest.current('cancel', 0, 0),
  })).current.panHandlers
}
// Counts the seconds in every frame through React state: the same way of working as Blood Native
export function useFrames(run, speed) {
  const [seconds, set] = useState(0)
  useEffect(() => {
    if (!run) return
    let id, last
    const step = (now) => {
      if (last) set((s) => s + ((now - last) / 1000) * speed)
      last = now
      id = requestAnimationFrame(step)
    }
    id = requestAnimationFrame(step)
    return () => cancelAnimationFrame(id)
  }, [run, speed])
  return seconds
}
