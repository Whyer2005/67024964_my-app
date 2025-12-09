import { Hono } from 'hono'
import * as z from 'zod'
import { zValidator } from '@hono/zod-validator'
import db from '../db/index.js'


const userRoutes = new Hono()

type User = {
    id: number
    password : string
    username : string
    firstname : string
    lastname : string
}

userRoutes.get('/',async (c) => {
    let sql = 'SELECT * FROM users'
    let stmt = db.prepare(sql)
    let users =await stmt.all()

    return c.json({ message: 'list of users',data : users })
})

userRoutes.get('/:id', (c) => {
    const { id } = c.req.param()
    let sql = 'SELECT * FROM users WHERE id = @id'
    let stmt = db.prepare<{id:string},User>(sql)
    let users = stmt.get({id:id})

    if (!users) {
        return c.json({message: 'User not found'}, 404)
    }
    
    return c.json({ 
        message: `User detail for ID: ${id}`,
        data : users
    })
})


const createUserSchema = z.object({
    username: z.string("กรุณากรอกชื้อผู้ใช้")
        .min(5, "ชื่อผู้ใช้ต้องมีความยาวอย่างน้อย 5 ตัวอักษร"),
    password: z.string("กรุณากรอกชื่อผู้ใช้"),
    firstname: z.string("กรุณากรอกชื้อจริง").optional(),
    lastname: z.string("กรุณากรอกนามสกุล").optional(),
})

userRoutes.post('/', 
    zValidator('json', createUserSchema)
    ,async (c) => {
        const body = await c.req.json()

        let sql = `INSERT INTO users
            (username, password, firstname, lastname)
            VALUES(@username, @password, @firstname, @lastname);
            `

        let stmt = db.prepare<Omit<User,"id">>(sql)
        let result = stmt.run(body)

        if (result.changes === 0) {
            return c.json({ message: 'Failed to create user' }, 500)
        }
        let lastRowid = result.lastInsertRowid as number

        let sql2 = 'SELECT * FROM users WHERE id = ?'
        let stmt2 = db.prepare<[number],User>(sql2)
        let newUser = stmt2.get(lastRowid)

        return c.json({ message: 'User created', data: newUser }, 201)

    })

export default userRoutes

