package db

import (
	"backend/models"
	"log"
	"os"
	"time"

	"gorm.io/driver/postgres"
	"gorm.io/driver/sqlite"
	"gorm.io/gorm"
)

var DB *gorm.DB

func Connect() {
	var database *gorm.DB
	var err error

	dbURL := os.Getenv("DATABASE_URL")
	if dbURL != "" {
		log.Println("DATABASE_URL found, connecting to PostgreSQL...")
		database, err = gorm.Open(postgres.New(postgres.Config{
			DSN:                  dbURL,
			PreferSimpleProtocol: true, // Required for Supabase PgBouncer Transaction Pooler (port 6543)
		}), &gorm.Config{
			PrepareStmt: false,
		})
		if err != nil {
			log.Fatalf("Failed to connect to PostgreSQL database: %v", err)
		}

		if sqlDB, err := database.DB(); err == nil {
			sqlDB.SetMaxIdleConns(5)
			sqlDB.SetMaxOpenConns(15)
			sqlDB.SetConnMaxLifetime(30 * time.Minute)
		}
	} else {
		log.Println("Connecting to local SQLite database (database.db)...")
		database, err = gorm.Open(sqlite.Open("database.db"), &gorm.Config{})
		if err != nil {
			log.Fatalf("Failed to connect to SQLite database: %v", err)
		}
	}

	// Fast boot for live PostgreSQL: skip slow multi-table AutoMigrate/seed round-trips
	// once tables already exist and contain initial data (override with RUN_MIGRATIONS=true).
	needsMigration := dbURL == "" || os.Getenv("RUN_MIGRATIONS") == "true"
	if !needsMigration {
		if !database.Migrator().HasTable(&models.ChristianQuestion{}) || !database.Migrator().HasTable(&models.ChristianQuestionComment{}) {
			needsMigration = true
		} else {
			var cqCount int64
			if err := database.Model(&models.CommonQuestion{}).Limit(1).Count(&cqCount).Error; err != nil || cqCount == 0 {
				needsMigration = true
			}
		}
	}

	if needsMigration {
		err = database.AutoMigrate(
			&models.User{},
			&models.MatrimonialProfile{},
			&models.SurveyResponse{},
			&models.CasteDenialQA{},
			&models.QAComment{},
			&models.CommonQuestion{},
			&models.CommonQuestionComment{},
			&models.ChristianQuestion{},
			&models.ChristianQuestionComment{},
			&models.ContactMessage{},
			&models.Article{},
			&models.Picture{},
		)
		if err != nil {
			log.Fatalf("Failed to migrate database: %v", err)
		}
		log.Println("Database connection established and models migrated successfully.")

		if dbURL != "" {
			seedPostgresFromSQLite(database)
		}
	} else {
		log.Println("Database connection established (fast-boot: schema already initialized).")
	}

	DB = database
}

func seedPostgresFromSQLite(pgDB *gorm.DB) {
	var cqCount int64
	pgDB.Model(&models.CommonQuestion{}).Count(&cqCount)

	var cdCount int64
	pgDB.Model(&models.CasteDenialQA{}).Count(&cdCount)

	var artCount int64
	pgDB.Model(&models.Article{}).Count(&artCount)

	if cqCount > 0 && cdCount > 0 {
		log.Println("PostgreSQL already contains data. Skipping seed.")
		return
	}

	if _, err := os.Stat("database.db"); os.IsNotExist(err) {
		log.Println("database.db does not exist, skipping initial seed.")
		return
	}

	sqliteDB, err := gorm.Open(sqlite.Open("database.db"), &gorm.Config{})
	if err != nil {
		log.Printf("Could not open SQLite database.db for seeding: %v\n", err)
		return
	}

	log.Println("Seeding PostgreSQL tables from SQLite database.db...")

	// 1. Caste Denial QAs
	if cdCount == 0 {
		var qas []models.CasteDenialQA
		if err := sqliteDB.Find(&qas).Error; err == nil && len(qas) > 0 {
			if err := pgDB.Create(&qas).Error; err != nil {
				log.Printf("Failed to seed CasteDenialQA: %v\n", err)
			} else {
				log.Printf("Successfully seeded %d CasteDenialQA rows.\n", len(qas))
				pgDB.Exec("SELECT setval(pg_get_serial_sequence('caste_denial_qas', 'id'), COALESCE((SELECT MAX(id) FROM caste_denial_qas), 1))")
			}
		}
	}

	// 2. Hindu's Questions
	if cqCount == 0 {
		var cqs []models.CommonQuestion
		if err := sqliteDB.Find(&cqs).Error; err == nil && len(cqs) > 0 {
			if err := pgDB.Create(&cqs).Error; err != nil {
				log.Printf("Failed to seed CommonQuestion: %v\n", err)
			} else {
				log.Printf("Successfully seeded %d CommonQuestion rows.\n", len(cqs))
				pgDB.Exec("SELECT setval(pg_get_serial_sequence('common_questions', 'id'), COALESCE((SELECT MAX(id) FROM common_questions), 1))")
			}
		}
	}

	// 3. Articles
	if artCount == 0 {
		var articles []models.Article
		if err := sqliteDB.Find(&articles).Error; err == nil && len(articles) > 0 {
			if err := pgDB.Create(&articles).Error; err != nil {
				log.Printf("Failed to seed Article: %v\n", err)
			} else {
				log.Printf("Successfully seeded %d Article rows.\n", len(articles))
				pgDB.Exec("SELECT setval(pg_get_serial_sequence('articles', 'id'), COALESCE((SELECT MAX(id) FROM articles), 1))")
			}
		}
	}

	// 4. Users
	var uCount int64
	pgDB.Model(&models.User{}).Count(&uCount)
	if uCount == 0 {
		var users []models.User
		if err := sqliteDB.Find(&users).Error; err == nil && len(users) > 0 {
			if err := pgDB.Create(&users).Error; err != nil {
				log.Printf("Failed to seed User: %v\n", err)
			} else {
				log.Printf("Successfully seeded %d User rows.\n", len(users))
				pgDB.Exec("SELECT setval(pg_get_serial_sequence('users', 'id'), COALESCE((SELECT MAX(id) FROM users), 1))")
			}
		}
	}

	// 5. Matrimonial Profiles
	var matCount int64
	pgDB.Model(&models.MatrimonialProfile{}).Count(&matCount)
	if matCount == 0 {
		var mats []models.MatrimonialProfile
		if err := sqliteDB.Find(&mats).Error; err == nil && len(mats) > 0 {
			if err := pgDB.Create(&mats).Error; err != nil {
				log.Printf("Failed to seed MatrimonialProfile: %v\n", err)
			} else {
				log.Printf("Successfully seeded %d MatrimonialProfile rows.\n", len(mats))
				pgDB.Exec("SELECT setval(pg_get_serial_sequence('matrimonial_profiles', 'id'), COALESCE((SELECT MAX(id) FROM matrimonial_profiles), 1))")
			}
		}
	}

	// 6. QA Comments
	var qaCommCount int64
	pgDB.Model(&models.QAComment{}).Count(&qaCommCount)
	if qaCommCount == 0 {
		var comments []models.QAComment
		if err := sqliteDB.Find(&comments).Error; err == nil && len(comments) > 0 {
			if err := pgDB.Create(&comments).Error; err != nil {
				log.Printf("Failed to seed QAComment: %v\n", err)
			} else {
				log.Printf("Successfully seeded %d QAComment rows.\n", len(comments))
				pgDB.Exec("SELECT setval(pg_get_serial_sequence('qa_comments', 'id'), COALESCE((SELECT MAX(id) FROM qa_comments), 1))")
			}
		}
	}

	// 7. Common Question Comments
	var cqCommCount int64
	pgDB.Model(&models.CommonQuestionComment{}).Count(&cqCommCount)
	if cqCommCount == 0 {
		var comments []models.CommonQuestionComment
		if err := sqliteDB.Find(&comments).Error; err == nil && len(comments) > 0 {
			if err := pgDB.Create(&comments).Error; err != nil {
				log.Printf("Failed to seed CommonQuestionComment: %v\n", err)
			} else {
				log.Printf("Successfully seeded %d CommonQuestionComment rows.\n", len(comments))
				pgDB.Exec("SELECT setval(pg_get_serial_sequence('common_question_comments', 'id'), COALESCE((SELECT MAX(id) FROM common_question_comments), 1))")
			}
		}
	}

	// 8. Survey Responses
	var surveyCount int64
	pgDB.Model(&models.SurveyResponse{}).Count(&surveyCount)
	if surveyCount == 0 {
		var surveys []models.SurveyResponse
		if err := sqliteDB.Find(&surveys).Error; err == nil && len(surveys) > 0 {
			if err := pgDB.Create(&surveys).Error; err != nil {
				log.Printf("Failed to seed SurveyResponse: %v\n", err)
			} else {
				log.Printf("Successfully seeded %d SurveyResponse rows.\n", len(surveys))
				pgDB.Exec("SELECT setval(pg_get_serial_sequence('survey_responses', 'id'), COALESCE((SELECT MAX(id) FROM survey_responses), 1))")
			}
		}
	}

	// 9. Contact Messages
	var contactCount int64
	pgDB.Model(&models.ContactMessage{}).Count(&contactCount)
	if contactCount == 0 {
		var contacts []models.ContactMessage
		if err := sqliteDB.Find(&contacts).Error; err == nil && len(contacts) > 0 {
			if err := pgDB.Create(&contacts).Error; err != nil {
				log.Printf("Failed to seed ContactMessage: %v\n", err)
			} else {
				log.Printf("Successfully seeded %d ContactMessage rows.\n", len(contacts))
				pgDB.Exec("SELECT setval(pg_get_serial_sequence('contact_messages', 'id'), COALESCE((SELECT MAX(id) FROM contact_messages), 1))")
			}
		}
	}

	log.Println("Seeding check completed successfully.")
}

