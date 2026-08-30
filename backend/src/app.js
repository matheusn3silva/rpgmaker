const express = require('express')
const cors = require('cors')
const cookieParser = require('cookie-parser')
const passport = require('passport')
const routes = require('./routes/routes')
const http = require('http')
const { setupSocket } = require('./lib/socket')

const swaggerUi = require('swagger-ui-express')
const swaggerSpec = require('./config/swagger')

const app = express()

app.use('/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
  customSiteTitle: 'RPG Maker API Docs',
}))

app.use([
  cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials: true
  }),
  cookieParser(),
  express.json(),
  passport.initialize()
])

app.use(routes)

const server = http.createServer(app)
setupSocket(server)

module.exports = server