/** Biljarden. Läget räknas i dukens egna pixlar. */
export interface Ball {
  x: number
  y: number
  speedX: number
  speedY: number
  color: string
}

export interface Pool {
  balls: Ball[]
  /** Om någon har stött sedan bollarna ställdes upp. */
  broken: boolean
}

const COLORS = [
  '#f2c14a', '#3d72b8', '#c93a32', '#7a4ac0', '#f47b20', '#1b2230', '#8c1822', '#e0688f', '#6fc3ee', '#eadfc8',
]
/** Där bollarnas mitt får vara. */
const EDGE = { left: 4, right: 122, top: 4, bottom: 38 }
const BALL_WIDTH = 4.8
const CUSHION = 0.85
const FRICTION = 0.75
/** Långsammare än så stannar bollen. */
const SLOWEST = 3
/** Delar varje steg, så att snabba bollar inte hinner förbi varandra. */
const PARTS = 3

/** Den vita bollen och de tio andra i en triangel. */
export function rackedPool(): Pool {
  const balls: Ball[] = [{ x: 29, y: 21, speedX: 0, speedY: 0, color: '#fff' }]
  for (let column = 0; column < 4; column++) {
    for (let i = 0; i <= column; i++) {
      balls.push({ x: 88 + column * 5, y: 21 + (i - column / 2) * 5, speedX: 0, speedY: 0, color: COLORS[balls.length - 1] })
    }
  }
  return { balls, broken: false }
}

export const isPoolRolling = ({ balls }: Pool): boolean => balls.some(({ speedX, speedY }) => speedX !== 0 || speedY !== 0)

/** Ett klick på bordet: sprängskott, eller nya bollar när det redan är spelat. aim är -1 till 1. */
export function hitPool(pool: Pool, aim: number): Pool {
  if (isPoolRolling(pool)) return pool
  if (pool.broken) return rackedPool()
  const [white, ...others] = pool.balls
  return { balls: [{ ...white, speedX: 190, speedY: aim * 7 }, ...others], broken: true }
}

function moveBall(ball: Ball, seconds: number): void {
  ball.x += ball.speedX * seconds
  ball.y += ball.speedY * seconds
  ball.speedX *= 1 - FRICTION * seconds
  ball.speedY *= 1 - FRICTION * seconds
  if (Math.hypot(ball.speedX, ball.speedY) < SLOWEST) ball.speedX = ball.speedY = 0
  if (ball.x < EDGE.left || ball.x > EDGE.right) {
    ball.speedX *= -CUSHION
    ball.x = Math.max(EDGE.left, Math.min(EDGE.right, ball.x))
  }
  if (ball.y < EDGE.top || ball.y > EDGE.bottom) {
    ball.speedY *= -CUSHION
    ball.y = Math.max(EDGE.top, Math.min(EDGE.bottom, ball.y))
  }
}

/** Två bollar som möts knuffar isär varandra och byter fart längs linjen mellan dem. */
function collide(a: Ball, b: Ball): void {
  const distance = Math.hypot(b.x - a.x, b.y - a.y) || 1
  if (distance >= BALL_WIDTH) return
  const x = (b.x - a.x) / distance
  const y = (b.y - a.y) / distance
  const overlap = (BALL_WIDTH - distance) / 2
  a.x -= x * overlap
  a.y -= y * overlap
  b.x += x * overlap
  b.y += y * overlap
  const push = ((a.speedX - b.speedX) * x + (a.speedY - b.speedY) * y) * 0.95
  if (push <= 0) return
  a.speedX -= push * x
  a.speedY -= push * y
  b.speedX += push * x
  b.speedY += push * y
}

/** Rullar bollarna seconds framåt. */
export function rollPool(pool: Pool, seconds: number): Pool {
  if (!isPoolRolling(pool)) return pool
  const balls = pool.balls.map((ball) => ({ ...ball }))
  for (let part = 0; part < PARTS; part++) {
    for (const ball of balls) moveBall(ball, seconds / PARTS)
    balls.forEach((ball, i) => balls.slice(i + 1).forEach((other) => collide(ball, other)))
  }
  return { ...pool, balls }
}

/** Som bordet ser ut när allt har stannat, för den som inte vill se rörelser. */
export function settledPool(pool: Pool): Pool {
  let settled = pool
  while (isPoolRolling(settled)) settled = rollPool(settled, 1 / 30)
  return settled
}
